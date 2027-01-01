-- Customer Service module (run after 002_ncr.sql)
alter table rmas
  add column if not exists reason text,
  add column if not exists claim_status text default 'none' check (claim_status in ('none','submitted','approved','rejected','paid')),
  add column if not exists approved_amount numeric,
  add column if not exists received_at timestamptz;

create table complaint_messages (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references companies on delete cascade,
  complaint_id uuid not null references complaints on delete cascade,
  author_id uuid references auth.users default auth.uid(),
  body text not null,
  internal boolean default false,
  from_customer boolean default false,
  created_at timestamptz default now()
);
create index on complaint_messages (complaint_id, created_at);

-- Generic yearly numbering: <PREFIX>-2026-0001
create or replace function set_doc_number() returns trigger
language plpgsql security definer set search_path = public as $$
declare prefix text := tg_argv[0] || '-' || to_char(now(), 'YYYY') || '-'; n int;
begin
  if coalesce(new.number, '') = '' then
    execute format('select coalesce(max(split_part(number, ''-'', 3)::int), 0) + 1 from %I where company_id = $1 and number like $2', tg_table_name)
      into n using new.company_id, prefix || '%';
    new.number := prefix || lpad(n::text, 4, '0');
  end if;
  return new;
end $$;
create trigger complaints_number before insert on complaints for each row execute function set_doc_number('CMP');
create trigger rmas_number before insert on rmas for each row execute function set_doc_number('RMA');

-- SLA must read customers even for portal users
alter function set_sla() security definer set search_path = public;

-- Auto-link complaint to production lot/serial; stamp resolution time
create or replace function complaint_autofill() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if new.lot_id is null and coalesce(new.serial, '') <> '' then
    select id into new.lot_id from lots where company_id = new.company_id and code = trim(new.serial) limit 1;
  end if;
  if new.status = 'closed' and (tg_op = 'INSERT' or old.status <> 'closed') then new.resolved_at := now(); end if;
  if new.status <> 'closed' then new.resolved_at := null; end if;
  return new;
end $$;
create trigger complaints_autofill before insert or update on complaints for each row execute function complaint_autofill();

-- First public staff reply stamps first_response_at; customer reply reopens "awaiting customer"
create or replace function complaint_message_hook() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if new.from_customer then
    update complaints set status = 'in_progress' where id = new.complaint_id and status = 'pending_review';
  elsif not new.internal then
    update complaints set first_response_at = now() where id = new.complaint_id and first_response_at is null;
  end if;
  return new;
end $$;
create trigger complaint_messages_hook after insert on complaint_messages for each row execute function complaint_message_hook();

-- RLS
alter table complaint_messages enable row level security;
create policy complaint_messages_read on complaint_messages for select using (is_member(company_id));
create policy complaint_messages_write on complaint_messages for insert with check (
  has_role(company_id, array['company_admin','quality_manager','customer_service']::app_role[]) and not from_customer);

-- Customer portal (portal user = customers.portal_user_id)
create or replace function is_portal_customer(cust uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from customers where id = cust and portal_user_id = auth.uid());
$$;

create policy customers_portal on customers for select using (portal_user_id = auth.uid());
create policy complaints_portal_insert on complaints for insert with check (
  channel = 'portal' and exists (select 1 from customers c where c.id = customer_id and c.portal_user_id = auth.uid() and c.company_id = complaints.company_id));
create policy messages_portal_read on complaint_messages for select using (
  not internal and exists (select 1 from complaints c where c.id = complaint_id and is_portal_customer(c.customer_id)));
create policy messages_portal_insert on complaint_messages for insert with check (
  from_customer and not internal and exists (select 1 from complaints c where c.id = complaint_id and c.company_id = complaint_messages.company_id and is_portal_customer(c.customer_id)));

-- Link portal login to customer records by verified email
create or replace function claim_portal() returns int
language sql security definer set search_path = public as $$
  with u as (
    update customers set portal_user_id = auth.uid()
    where portal_user_id is null and lower(email) = lower(auth.jwt()->>'email')
      and exists (select 1 from auth.users where id = auth.uid() and email_confirmed_at is not null)
    returning 1)
  select count(*)::int from u;
$$;

-- Customer-safe 8D summary (no internal costs / notes)
create or replace function portal_8d(cid uuid) returns jsonb
language sql stable security definer set search_path = public as $$
  select jsonb_build_object(
    'number', n.number, 'status', n.status, 'problem', n.title, 'root_cause', n.root_cause,
    'team', n.eight_d->>'team', 'closure', n.eight_d->>'d8', 'closed_at', n.closed_at,
    'actions', coalesce((select jsonb_agg(jsonb_build_object('kind', a.kind, 'description', a.description, 'status', a.status, 'verified', a.effectiveness_verified) order by a.created_at)
                         from capa_actions a where a.ncr_id = n.id), '[]'::jsonb))
  from complaints c join ncrs n on n.id = c.ncr_id
  where c.id = cid and (is_portal_customer(c.customer_id) or is_member(c.company_id));
$$;

alter publication supabase_realtime add table complaint_messages, rmas;
