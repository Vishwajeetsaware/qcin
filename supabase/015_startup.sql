-- Startup extras (run after 014_manual_payments.sql). Idempotent: safe to re-run.
-- 1) New roles  2) Free / Solo tier with limits  3) Integrations: Telegram, WhatsApp, Zapier, Google Sheets, webhooks
-- Delivery uses pg_net (free on Supabase): requests are sent straight from Postgres, asynchronously, no cron needed.

-- ---------- 1. Roles ----------
-- Product names → DB roles: Founder = company_admin, Quality = quality_manager / inspector.
-- New: plant_manager (inherits Quality Manager + Customer Service rights) and supervisor (inherits Inspector rights).
-- Customer Portal users are external contacts handled by /portal, not memberships.
alter type app_role add value if not exists 'plant_manager';
alter type app_role add value if not exists 'supervisor';

-- Role inheritance lives in one place, so every existing policy picks up the new roles automatically.
-- (Compared as text so this file can run in the same transaction that adds the enum values.)
create or replace function has_role(cid uuid, roles app_role[]) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from memberships m where m.company_id = cid and m.user_id = auth.uid() and (
      m.role = any(roles)
      or (m.role::text = 'plant_manager' and roles::text[] && array['quality_manager','customer_service','inspector','operator'])
      or (m.role::text = 'supervisor' and roles::text[] && array['inspector','operator'])))
    or exists (select 1 from profiles where id = auth.uid() and is_super_admin);
$$;

-- ---------- 2. Free / Solo tier ----------
alter table subscriptions drop constraint if exists subscriptions_plan_check,
  add constraint subscriptions_plan_check check (plan in ('free','starter','professional','enterprise'));

create or replace function guard_subscription_upgrade() returns trigger language plpgsql as $$
begin
  if coalesce(auth.jwt() ->> 'role', '') <> 'service_role'
     and old.plan = 'starter' and new.plan not in ('starter','free') and old.upgrade_locked_until > now() then
    raise exception 'Upgrades are available after %', old.upgrade_locked_until;
  end if;
  new.updated_at := now();
  return new;
end $$;

-- Free/Solo limits (keep in sync with FREE_LIMITS in lib/pricing.ts)
create or replace function free_limits() returns jsonb language sql immutable as $$
  select '{"users": 2, "plants": 1, "inspections_per_month": 100}'::jsonb $$;

create or replace function is_free_plan(cid uuid) returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from subscriptions where company_id = cid and plan = 'free') $$;

create or replace function enforce_free_limits() returns trigger language plpgsql security definer set search_path = public as $$
declare n int; lim int;
begin
  if not is_free_plan(new.company_id) then return new; end if;
  if tg_table_name = 'memberships' then
    select count(*) into n from memberships where company_id = new.company_id; lim := (free_limits() ->> 'users')::int;
  elsif tg_table_name = 'plants' then
    select count(*) into n from plants where company_id = new.company_id; lim := (free_limits() ->> 'plants')::int;
  else
    select count(*) into n from inspections where company_id = new.company_id and created_at >= date_trunc('month', now());
    lim := (free_limits() ->> 'inspections_per_month')::int;
  end if;
  if n >= lim then raise exception 'Free plan limit reached (% %). Upgrade in Plan & billing.', lim, replace(tg_table_name, '_', ' '); end if;
  return new;
end $$;
drop trigger if exists free_limit on memberships;
create trigger free_limit before insert on memberships for each row execute function enforce_free_limits();
drop trigger if exists free_limit on plants;
create trigger free_limit before insert on plants for each row execute function enforce_free_limits();
drop trigger if exists free_limit on inspections;
create trigger free_limit before insert on inspections for each row execute function enforce_free_limits();

-- A company admin can switch to Free at any time unless a paid period is still running
create or replace function choose_free_plan(cid uuid) returns void language plpgsql security definer set search_path = public as $$
begin
  if not has_role(cid, array['company_admin']::app_role[]) then raise exception 'Only the founder / company admin can change the plan'; end if;
  if exists (select 1 from subscriptions where company_id = cid and status = 'active' and plan <> 'free' and current_period_end > now()) then
    raise exception 'Your paid plan is still active; you can switch to Free after it ends';
  end if;
  update subscriptions set plan = 'free', status = 'active', billing_cycle = null, current_period_end = null where company_id = cid;
end $$;
revoke all on function choose_free_plan(uuid) from public, anon;
grant execute on function choose_free_plan(uuid) to authenticated;

-- ---------- 3. Integrations ----------
create extension if not exists pg_net;

-- Server-side secrets readable only by security-definer functions (no RLS policies = no client access)
create table if not exists app_secrets (key text primary key, value text not null);
alter table app_secrets enable row level security;
-- Set once in the SQL editor:
--   insert into app_secrets values ('telegram_bot_token', '123456:ABC...'), ('site_url', 'https://your-domain')
--   on conflict (key) do update set value = excluded.value;

create table if not exists integrations (
  company_id uuid primary key references companies on delete cascade,
  telegram_chat_id text,
  whatsapp_phone text,          -- international format without +, e.g. 919876543210
  whatsapp_apikey text,         -- CallMeBot key for that phone (free)
  zapier_url text,              -- Zapier "Catch Hook" URL
  sheets_url text,              -- Google Apps Script web-app URL (see Settings → Integrations)
  webhook_url text,             -- any other HTTPS endpoint (Make, n8n, Pabbly…)
  alert_events text[] not null default '{ncr.created,inspection.failed,complaint.created}',
  updated_at timestamptz default now()
);
alter table integrations enable row level security;
drop policy if exists integrations_admin on integrations;
create policy integrations_admin on integrations for all
  using (has_role(company_id, array['company_admin']::app_role[])) with check (has_role(company_id, array['company_admin']::app_role[]));
alter table integrations drop constraint if exists integrations_https;
alter table integrations add constraint integrations_https check (
  coalesce(zapier_url, 'https://') like 'https://%' and coalesce(sheets_url, 'https://') like 'https://%' and coalesce(webhook_url, 'https://') like 'https://%');

-- Sends one event to every configured channel. Never raises: a broken integration must not block quality records.
--   Chat alerts (Telegram / WhatsApp) only for events listed in alert_events.
--   Data sync (Zapier / Sheets / webhook) receives every event.
create or replace function dispatch_event(cid uuid, ev text, title text, link text, data jsonb) returns void
language plpgsql security definer set search_path = public, net as $$
declare
  i integrations; tok text; site text; msg text; body jsonb;
begin
  select * into i from integrations where company_id = cid;
  if not found then return; end if;
  select value into tok from app_secrets where key = 'telegram_bot_token';
  select coalesce((select value from app_secrets where key = 'site_url'), '') into site;
  msg := 'QCIN: ' || title || coalesce(E'\n' || site || link, '');
  body := jsonb_build_object('event', ev, 'title', title, 'link', site || coalesce(link, ''),
    'company', (select name from companies where id = cid), 'sent_at', now(), 'data', data);

  if ev = any(i.alert_events) or ev = 'test' then
    if i.telegram_chat_id is not null and tok is not null then
      perform net.http_post(url := 'https://api.telegram.org/bot' || tok || '/sendMessage',
        body := jsonb_build_object('chat_id', i.telegram_chat_id, 'text', msg));
    end if;
    if i.whatsapp_phone is not null and i.whatsapp_apikey is not null then
      perform net.http_get(url := 'https://api.callmebot.com/whatsapp.php',
        params := jsonb_build_object('phone', i.whatsapp_phone, 'text', msg, 'apikey', i.whatsapp_apikey));
    end if;
  end if;
  if i.zapier_url is not null then perform net.http_post(url := i.zapier_url, body := body); end if;
  if i.sheets_url is not null then perform net.http_post(url := i.sheets_url, body := body); end if;
  if i.webhook_url is not null then perform net.http_post(url := i.webhook_url, body := body); end if;
exception when others then
  raise warning 'dispatch_event failed: %', sqlerrm;
end $$;
revoke all on function dispatch_event(uuid, text, text, text, jsonb) from public, anon, authenticated;

-- "Send test" button in Settings
create or replace function test_integrations(cid uuid) returns void language plpgsql security definer set search_path = public as $$
begin
  if not has_role(cid, array['company_admin']::app_role[]) then raise exception 'Only the founder / company admin can test integrations'; end if;
  perform dispatch_event(cid, 'test', 'Test message — your QCIN integration works', '/settings?tab=integrations', '{}'::jsonb);
end $$;
revoke all on function test_integrations(uuid) from public, anon;
grant execute on function test_integrations(uuid) to authenticated;

-- Event triggers
create or replace function emit_quality_event() returns trigger language plpgsql security definer set search_path = public as $$
begin
  if tg_table_name = 'ncrs' then
    perform dispatch_event(new.company_id, 'ncr.created', format('New NCR %s (%s): %s', new.number, new.severity, new.title), '/ncr/' || new.id,
      jsonb_build_object('id', new.id, 'number', new.number, 'title', new.title, 'severity', new.severity, 'status', new.status,
        'defect_code', new.defect_code, 'qty_affected', new.qty_affected, 'cost', new.cost, 'created_at', new.created_at));
  elsif tg_table_name = 'complaints' then
    perform dispatch_event(new.company_id, 'complaint.created', format('New complaint %s (%s): %s', new.number, new.severity, new.subject), '/complaints/' || new.id,
      jsonb_build_object('id', new.id, 'number', new.number, 'subject', new.subject, 'severity', new.severity, 'channel', new.channel,
        'sla_due_at', new.sla_due_at, 'created_at', new.created_at));
  elsif tg_table_name = 'inspections' and new.status = 'closed' then
    perform dispatch_event(new.company_id, case when new.passed then 'inspection.passed' else 'inspection.failed' end,
      format('Inspection %s — %s/%s defective', case when new.passed then 'PASSED' else 'FAILED' end, new.defect_qty, new.inspected_qty),
      '/inspections/' || new.id,
      jsonb_build_object('id', new.id, 'type', new.type, 'passed', new.passed, 'inspected_qty', new.inspected_qty,
        'defect_qty', new.defect_qty, 'shift', new.shift, 'created_at', new.created_at));
  end if;
  return new;
end $$;
drop trigger if exists quality_event on ncrs;
create trigger quality_event after insert on ncrs for each row execute function emit_quality_event();
drop trigger if exists quality_event on complaints;
create trigger quality_event after insert on complaints for each row execute function emit_quality_event();
drop trigger if exists quality_event on inspections;
create trigger quality_event after insert on inspections for each row execute function emit_quality_event();

-- ---------- 4. Shop-floor Lite: photo / voice evidence on NCRs ----------
-- Files live in the existing private 'evidence' bucket under <company_id>/ncr/<ncr_id>/...
alter table ncrs add column if not exists evidence text[] default '{}';
