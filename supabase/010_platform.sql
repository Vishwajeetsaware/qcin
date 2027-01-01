-- Reporting, notifications/escalations, settings (run after 009_training.sql)

-- Company settings: workflow rules + custom fields
create table company_settings (
  company_id uuid primary key references companies on delete cascade,
  escalation_days int default 3,
  ncr_require_containment boolean default true,
  ncr_require_effectiveness boolean default true,
  auto_ncr_on_failed_inspection boolean default false,
  custom_fields jsonb default '[]',   -- [{ id, entity: ncrs|complaints|lots, label, type: text|number|date|select, options: [], required }]
  updated_at timestamptz default now()
);
insert into company_settings (company_id) select id from companies on conflict do nothing;
create or replace function create_company_settings() returns trigger
language plpgsql security definer set search_path = public as $$
begin insert into company_settings (company_id) values (new.id) on conflict do nothing; return new; end $$;
create trigger companies_settings after insert on companies for each row execute function create_company_settings();
alter table company_settings enable row level security;
create policy company_settings_read on company_settings for select using (is_member(company_id));
create policy company_settings_admin on company_settings for update using (has_role(company_id, array['company_admin']::app_role[]));

alter table ncrs add column if not exists custom jsonb default '{}';
alter table complaints add column if not exists custom jsonb default '{}';
alter table lots add column if not exists custom jsonb default '{}';

-- Notifications: preferences, dedupe for escalations, email tracking
alter table profiles add column if not exists email_notifications boolean default true;
alter table notifications add column if not exists dedupe_key text, add column if not exists emailed_at timestamptz;
create unique index if not exists notifications_dedupe on notifications (user_id, dedupe_key);
create index if not exists notifications_user on notifications (user_id, created_at desc);

-- Invitations (no service key needed): existing users are added now, new users on sign-up
create table invitations (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references companies on delete cascade,
  email text not null,
  role app_role not null default 'viewer',
  invited_by uuid references auth.users default auth.uid(),
  accepted_at timestamptz,
  created_at timestamptz default now(),
  unique (company_id, email)
);
alter table invitations enable row level security;
create policy invitations_read on invitations for select using (is_member(company_id));
create policy invitations_admin on invitations for all using (has_role(company_id, array['company_admin']::app_role[]));

create or replace function invite_member(cid uuid, addr text, r app_role) returns text
language plpgsql security definer set search_path = public as $$
declare uid uuid;
begin
  if not has_role(cid, array['company_admin']::app_role[]) then raise exception 'Only company admins can invite users'; end if;
  select id into uid from auth.users where lower(email) = lower(trim(addr));
  if uid is not null then
    insert into profiles (id) values (uid) on conflict do nothing;
    insert into memberships (company_id, user_id, role) values (cid, uid, r) on conflict (company_id, user_id) do update set role = excluded.role;
    return 'added';
  end if;
  insert into invitations (company_id, email, role) values (cid, lower(trim(addr)), r)
  on conflict (company_id, email) do update set role = excluded.role, accepted_at = null;
  return 'invited';
end $$;

create or replace function handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
declare cid uuid;
begin
  insert into profiles (id, full_name) values (new.id, new.raw_user_meta_data->>'full_name') on conflict (id) do nothing;
  if exists (select 1 from invitations where email = lower(new.email) and accepted_at is null) then
    insert into memberships (company_id, user_id, role)
      select company_id, new.id, role from invitations where email = lower(new.email) and accepted_at is null on conflict do nothing;
    update invitations set accepted_at = now() where email = lower(new.email) and accepted_at is null;
  elsif coalesce(new.raw_user_meta_data->>'company', '') <> '' then
    insert into companies (name, slug)
    values (new.raw_user_meta_data->>'company',
            lower(regexp_replace(new.raw_user_meta_data->>'company', '[^a-zA-Z0-9]+', '-', 'g')) || '-' || substr(new.id::text, 1, 6))
    returning id into cid;
    insert into memberships (company_id, user_id, role) values (cid, new.id, 'company_admin');
    insert into plants (company_id, name, code) values (cid, 'Main Plant', 'P1');
  end if;
  return new;
end $$;

create or replace function company_members(cid uuid) returns table (user_id uuid, role app_role, full_name text, email text)
language sql stable security definer set search_path = public as $$
  select m.user_id, m.role, p.full_name, u.email::text
  from memberships m join auth.users u on u.id = m.user_id left join profiles p on p.id = m.user_id
  where m.company_id = cid and is_member(cid)
  order by p.full_name nulls last;
$$;

-- Workflow: optionally raise an NCR automatically for every failed inspection
create or replace function auto_ncr_from_inspection() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if new.passed = false
     and coalesce((select auto_ncr_on_failed_inspection from company_settings where company_id = new.company_id), false)
     and not exists (select 1 from ncrs where inspection_id = new.id) then
    insert into ncrs (company_id, title, description, severity, status, lot_id, inspection_id, qty_affected)
    values (new.company_id,
      'Failed inspection – ' || coalesce((select name from checklist_templates where id = new.template_id), 'auto-raised'),
      'Automatically raised: ' || new.defect_qty || ' defective of ' || new.inspected_qty || ' inspected.',
      'medium', 'open', new.lot_id, new.id, nullif(new.defect_qty, 0));
  end if;
  return new;
end $$;
create trigger inspections_auto_ncr after insert on inspections for each row execute function auto_ncr_from_inspection();

-- Escalation engine: idempotent (dedupe_key), safe to run as often as you like
create or replace function run_escalations() returns int
language plpgsql security definer set search_path = public as $$
declare n int;
begin
  insert into notifications (company_id, user_id, title, body, link, dedupe_key)
  select x.company_id, x.user_id, x.title, x.body, x.link, x.k from (
    select n.company_id, n.owner_id as user_id, 'NCR overdue: ' || n.number as title, n.title as body, '/ncr/' || n.id as link, 'ncr-overdue:' || n.id || ':' || current_date as k
      from ncrs n where n.owner_id is not null and n.status not in ('closed','cancelled') and n.due_date < current_date
    union all
    select n.company_id, m.user_id, 'Escalation: ' || n.number || ' is ' || (current_date - n.due_date) || ' days overdue', n.title, '/ncr/' || n.id, 'ncr-esc:' || n.id || ':' || current_date
      from ncrs n join company_settings s on s.company_id = n.company_id
      join memberships m on m.company_id = n.company_id and m.role in ('company_admin','quality_manager')
      where n.status not in ('closed','cancelled') and n.due_date < current_date - s.escalation_days
    union all
    select a.company_id, a.owner_id, 'CAPA action overdue', a.description, '/ncr/' || a.ncr_id, 'capa-overdue:' || a.id || ':' || current_date
      from capa_actions a where a.owner_id is not null and a.status <> 'closed' and a.due_date < current_date
    union all
    select c.company_id, m.user_id, 'SLA breached: ' || c.number, c.subject, '/complaints/' || c.id, 'sla:' || c.id
      from complaints c join memberships m on m.company_id = c.company_id and m.role in ('company_admin','quality_manager','customer_service')
      where c.first_response_at is null and c.status not in ('closed','cancelled') and c.sla_due_at < now()
    union all
    select g.company_id, m.user_id,
      case when g.next_due < current_date then 'Gauge overdue: ' else 'Calibration due soon: ' end || g.code,
      g.name || ' — due ' || to_char(g.next_due, 'YYYY-MM-DD'), '/calibration/' || g.id,
      'gauge:' || g.id || ':' || g.next_due || ':' || (g.next_due < current_date)
      from gauges g join memberships m on m.company_id = g.company_id
        and ((g.owner_id is null and m.role in ('company_admin','quality_manager')) or m.user_id = g.owner_id)
      where g.status = 'in_service' and g.next_due <= current_date + 7
    union all
    select f.company_id, f.owner_id, 'Audit finding overdue', f.description, '/audits/' || f.audit_id, 'finding:' || f.id || ':' || current_date
      from audit_findings f where f.owner_id is not null and f.status = 'open' and f.due_date < current_date
    union all
    select a.company_id, a.auditor_id, 'Audit not started: ' || a.title, 'Scheduled ' || to_char(a.scheduled_at, 'YYYY-MM-DD'), '/audits/' || a.id, 'audit-late:' || a.id
      from audits a where a.auditor_id is not null and a.status = 'open' and a.scheduled_at < current_date
    union all
    select u.company_id, u.user_id, 'Competence expiring: ' || s.name, 'Requalify before ' || to_char(u.expires_at, 'YYYY-MM-DD'), '/training/' || u.user_id, 'skill:' || u.skill_id || ':' || u.expires_at
      from user_skills u join skills s on s.id = u.skill_id where u.level > 0 and u.expires_at <= current_date + 30
    union all
    select d.company_id, d.owner_id, 'Document review due: ' || d.code, d.title, '/documents/' || d.id, 'doc-review:' || d.id || ':' || d.effective_at::date
      from documents d where d.owner_id is not null and d.status = 'open' and d.effective_at + make_interval(months => d.review_months) < now()
  ) x where x.user_id is not null
  on conflict (user_id, dedupe_key) do nothing;
  get diagnostics n = row_count;
  return n;
end $$;

-- Emails are claimed by the server cron (service role only)
create or replace function claim_notification_emails(lim int default 100) returns table (id uuid, email text, title text, body text, link text)
language sql security definer set search_path = public as $$
  with picked as (
    select n.id from notifications n join profiles p on p.id = n.user_id
    where n.emailed_at is null and not n.read and coalesce(p.email_notifications, true) and n.created_at > now() - interval '2 days'
    order by n.created_at limit lim for update of n skip locked
  ), upd as (
    update notifications n set emailed_at = now() from picked where n.id = picked.id returning n.id, n.user_id, n.title, n.body, n.link
  )
  select upd.id, u.email::text, upd.title, upd.body, upd.link from upd join auth.users u on u.id = upd.user_id;
$$;
revoke all on function run_escalations() from public, anon, authenticated;
revoke all on function claim_notification_emails(int) from public, anon, authenticated;
grant execute on function run_escalations(), claim_notification_emails(int) to service_role;

-- Hourly database schedule: see 011_cron.sql
