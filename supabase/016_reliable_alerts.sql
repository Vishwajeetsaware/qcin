-- Reliable alerts, digests, customer 8D / escalation emails, portal warranty claims (run after 015_startup.sql). Idempotent.
--
-- Delivery model (replaces the fire-and-forget sends of 015):
--   trigger → event_outbox row → pg_net "kick" to /api/jobs → server sends WhatsApp (Meta Cloud API) / Telegram / webhooks
--   with retries + exponential backoff. pg_cron also calls /api/jobs every 5 minutes for retries, digests and customer emails.
-- One-time setup (SQL editor): the jobs secret must equal CRON_SECRET in Vercel.
--   insert into app_secrets values ('jobs_secret', '<same as CRON_SECRET>'), ('site_url', 'https://your-domain')
--   on conflict (key) do update set value = excluded.value;

-- ---------- Outbox ----------
create table if not exists event_outbox (
  id bigserial primary key,
  company_id uuid not null references companies on delete cascade,
  event text not null,
  title text not null,
  link text,
  payload jsonb not null default '{}',
  attempts int not null default 0,
  next_try_at timestamptz not null default now(),
  last_error text,
  sent_at timestamptz,
  created_at timestamptz default now()
);
create index if not exists event_outbox_due on event_outbox (next_try_at) where sent_at is null;
alter table event_outbox enable row level security; -- service role only

-- Calls /api/jobs right away so alerts arrive in seconds, not at the next cron tick
create or replace function kick_jobs() returns void language plpgsql security definer set search_path = public, net as $$
declare site text; secret text;
begin
  select value into site from app_secrets where key = 'site_url';
  select value into secret from app_secrets where key = 'jobs_secret';
  if site is null or secret is null then return; end if;
  perform net.http_post(url := site || '/api/jobs', body := '{}'::jsonb,
    headers := jsonb_build_object('Content-Type', 'application/json', 'Authorization', 'Bearer ' || secret));
exception when others then raise warning 'kick_jobs failed: %', sqlerrm;
end $$;
revoke all on function kick_jobs() from public, anon, authenticated;

-- Same signature as 015, now only queues (never raises, never blocks the insert)
create or replace function dispatch_event(cid uuid, ev text, title text, link text, data jsonb) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not exists (select 1 from integrations where company_id = cid) then return; end if;
  insert into event_outbox (company_id, event, title, link, payload) values (cid, ev, title, link, coalesce(data, '{}'));
  perform kick_jobs();
exception when others then raise warning 'dispatch_event failed: %', sqlerrm;
end $$;
revoke all on function dispatch_event(uuid, text, text, text, jsonb) from public, anon, authenticated;

-- Atomically claims due rows (skip locked → safe when two job runs overlap). Backoff: 1, 4, 9, 16, 25 minutes.
create or replace function claim_outbox(lim int default 50) returns setof event_outbox
language sql security definer set search_path = public as $$
  update event_outbox o set attempts = o.attempts + 1, next_try_at = now() + make_interval(mins => (o.attempts + 1) * (o.attempts + 1))
  where o.id in (select id from event_outbox where sent_at is null and attempts < 6 and next_try_at <= now()
                 order by id limit lim for update skip locked)
  returning o.*;
$$;
revoke all on function claim_outbox(int) from public, anon, authenticated;
grant execute on function claim_outbox(int) to service_role;

-- ---------- Email digests ----------
alter table profiles
  add column if not exists digest text not null default 'weekly',
  add column if not exists digest_sent_at timestamptz;
alter table profiles drop constraint if exists profiles_digest_check,
  add constraint profiles_digest_check check (digest in ('off','daily','weekly'));

-- ---------- Customer-facing emails ----------
alter table ncrs add column if not exists eight_d_sent_at timestamptz;
alter table complaints add column if not exists escalated_at timestamptz;
alter table customers add column if not exists notify_customer boolean not null default true;

-- Mark old closed NCRs as already sent so enabling this doesn't email historic 8Ds
update ncrs set eight_d_sent_at = now() where status = 'closed' and eight_d_sent_at is null;

-- ---------- Portal warranty claims ----------
alter table rmas
  add column if not exists serial text,
  add column if not exists invoice_ref text,
  add column if not exists purchase_date date,
  add column if not exists in_warranty boolean;
alter table customers add column if not exists warranty_months int not null default 12;

create or replace function portal_warranty_claim(cust uuid, p_serial text, p_invoice text, p_purchase date, p_qty numeric, p_reason text, p_amount numeric)
returns text language plpgsql security definer set search_path = public as $$
declare c customers; num text;
begin
  select * into c from customers where id = cust and portal_user_id = auth.uid();
  if not found then raise exception 'Not your customer account'; end if;
  if length(trim(coalesce(p_reason, ''))) < 5 then raise exception 'Describe the failure'; end if;
  insert into rmas (company_id, customer_id, qty, reason, is_warranty, claim_amount, claim_status, status, serial, invoice_ref, purchase_date, in_warranty)
  values (c.company_id, c.id, greatest(coalesce(p_qty, 1), 1), trim(p_reason), true, greatest(coalesce(p_amount, 0), 0), 'submitted', 'open',
          nullif(trim(p_serial), ''), nullif(trim(p_invoice), ''), p_purchase,
          case when p_purchase is null then null else p_purchase + make_interval(months => c.warranty_months) >= current_date end)
  returning number into num;
  -- tell the customer-quality team
  insert into notifications (company_id, user_id, title, body, link)
  select c.company_id, m.user_id, 'Warranty claim ' || num || ' from ' || c.name, trim(p_reason), '/complaints/rma'
  from memberships m where m.company_id = c.company_id and m.role::text in ('company_admin','plant_manager','quality_manager','customer_service');
  return num;
end $$;
revoke all on function portal_warranty_claim(uuid, text, text, date, numeric, text, numeric) from public, anon;
grant execute on function portal_warranty_claim(uuid, text, text, date, numeric, text, numeric) to authenticated;

-- ---------- Schedule ----------
create extension if not exists pg_cron;
select cron.unschedule(jobid) from cron.job where jobname = 'qcin-jobs';
select cron.schedule('qcin-jobs', '*/5 * * * *', 'select public.kick_jobs()');
