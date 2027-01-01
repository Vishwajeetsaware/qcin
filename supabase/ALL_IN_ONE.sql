-- QCIN multi-tenant schema with RLS
create extension if not exists "pgcrypto";

create type app_role as enum ('super_admin','company_admin','quality_manager','inspector','operator','customer_service','viewer','auditor');
create type status_t as enum ('draft','open','in_progress','pending_review','closed','cancelled');
create type severity_t as enum ('low','medium','high','critical');

create table companies (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  slug text unique not null,
  created_at timestamptz default now()
);

create table profiles (
  id uuid primary key references auth.users on delete cascade,
  full_name text,
  avatar_url text,
  is_super_admin boolean default false,
  created_at timestamptz default now()
);

create table memberships (
  company_id uuid references companies on delete cascade,
  user_id uuid references auth.users on delete cascade,
  role app_role not null default 'viewer',
  primary key (company_id, user_id)
);

create table plants (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references companies on delete cascade,
  name text not null,
  code text,
  timezone text default 'UTC'
);

create table user_plants (
  user_id uuid references auth.users on delete cascade,
  plant_id uuid references plants on delete cascade,
  primary key (user_id, plant_id)
);

create table lines (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references companies on delete cascade,
  plant_id uuid not null references plants on delete cascade,
  name text not null
);

create table suppliers (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references companies on delete cascade,
  name text not null,
  code text,
  rating numeric(4,2),
  approved boolean default false
);

create table customers (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references companies on delete cascade,
  name text not null,
  email text,
  sla_hours int default 24,
  portal_user_id uuid references auth.users
);

create table products (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references companies on delete cascade,
  sku text not null,
  name text not null,
  specs jsonb default '{}'
);

create table lots (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references companies on delete cascade,
  plant_id uuid references plants,
  line_id uuid references lines,
  product_id uuid references products,
  supplier_id uuid references suppliers,
  code text not null,
  kind text not null default 'lot' check (kind in ('lot','batch','serial','material')),
  supplier_lot text,
  qty numeric,
  produced_at timestamptz default now(),
  shift text,
  unique (company_id, code)
);

create table lot_links (
  parent_id uuid references lots on delete cascade,
  child_id uuid references lots on delete cascade,
  company_id uuid not null references companies on delete cascade,
  qty numeric,
  primary key (parent_id, child_id)
);

create table checklist_templates (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references companies on delete cascade,
  name text not null,
  version int default 1,
  steps jsonb not null default '[]',
  active boolean default true
);

create table inspections (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references companies on delete cascade,
  plant_id uuid references plants,
  line_id uuid references lines,
  lot_id uuid references lots,
  template_id uuid references checklist_templates,
  type text default 'in_process' check (type in ('incoming','in_process','final','audit')),
  inspector_id uuid references auth.users,
  results jsonb default '[]',
  passed boolean,
  inspected_qty int default 0,
  defect_qty int default 0,
  signature_url text,
  evidence text[] default '{}',
  shift text,
  status status_t default 'draft',
  created_at timestamptz default now()
);

create table measurements (
  id bigint generated always as identity primary key,
  company_id uuid not null references companies on delete cascade,
  inspection_id uuid references inspections on delete cascade,
  characteristic text not null,
  value numeric not null,
  lsl numeric, usl numeric, target numeric,
  subgroup int,
  measured_at timestamptz default now()
);

create table ncrs (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references companies on delete cascade,
  number text not null,
  title text not null,
  description text,
  severity severity_t default 'medium',
  status status_t default 'open',
  lot_id uuid references lots,
  inspection_id uuid references inspections,
  customer_id uuid references customers,
  supplier_id uuid references suppliers,
  defect_code text,
  qty_affected numeric,
  cost numeric default 0,
  five_why jsonb default '[]',
  fishbone jsonb default '{}',
  eight_d jsonb default '{}',
  owner_id uuid references auth.users,
  due_date date,
  created_at timestamptz default now(),
  unique (company_id, number)
);

create table capa_actions (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references companies on delete cascade,
  ncr_id uuid references ncrs on delete cascade,
  kind text not null check (kind in ('containment','corrective','preventive')),
  description text not null,
  owner_id uuid references auth.users,
  due_date date,
  status status_t default 'open',
  effectiveness_verified boolean,
  effectiveness_notes text
);

create table complaints (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references companies on delete cascade,
  customer_id uuid not null references customers,
  number text not null,
  channel text default 'email' check (channel in ('email','phone','portal','web','field')),
  subject text not null,
  description text,
  severity severity_t default 'medium',
  status status_t default 'open',
  lot_id uuid references lots,
  serial text,
  ncr_id uuid references ncrs,
  first_response_at timestamptz,
  resolved_at timestamptz,
  sla_due_at timestamptz,
  created_at timestamptz default now(),
  unique (company_id, number)
);

create table rmas (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references companies on delete cascade,
  complaint_id uuid references complaints,
  customer_id uuid references customers,
  number text not null,
  qty numeric,
  disposition text check (disposition in ('repair','replace','credit','scrap','return_to_stock')),
  is_warranty boolean default false,
  claim_amount numeric default 0,
  status status_t default 'open',
  created_at timestamptz default now()
);

create table documents (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references companies on delete cascade,
  code text not null,
  title text not null,
  kind text default 'sop' check (kind in ('sop','work_instruction','coa','policy','form')),
  version int default 1,
  file_path text,
  supplier_id uuid references suppliers,
  status status_t default 'draft',
  approved_by uuid references auth.users,
  effective_at timestamptz
);

create table acknowledgments (
  document_id uuid references documents on delete cascade,
  user_id uuid references auth.users on delete cascade,
  company_id uuid not null references companies on delete cascade,
  acknowledged_at timestamptz default now(),
  primary key (document_id, user_id)
);

create table gauges (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references companies on delete cascade,
  code text not null,
  name text not null,
  interval_days int default 365,
  last_calibrated date,
  next_due date
);

create table audits (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references companies on delete cascade,
  title text not null,
  standard text default 'ISO 9001',
  scheduled_at date,
  auditor_id uuid references auth.users,
  findings jsonb default '[]',
  status status_t default 'open'
);

create table competencies (
  company_id uuid not null references companies on delete cascade,
  user_id uuid references auth.users on delete cascade,
  skill text not null,
  level int check (level between 0 and 4),
  expires_at date,
  primary key (company_id, user_id, skill)
);

create table notifications (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references companies on delete cascade,
  user_id uuid not null references auth.users on delete cascade,
  title text not null,
  body text,
  link text,
  read boolean default false,
  created_at timestamptz default now()
);

-- Helpers
create or replace function is_member(cid uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from memberships where company_id = cid and user_id = auth.uid())
      or exists (select 1 from profiles where id = auth.uid() and is_super_admin);
$$;

create or replace function has_role(cid uuid, roles app_role[]) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from memberships where company_id = cid and user_id = auth.uid() and role = any(roles))
      or exists (select 1 from profiles where id = auth.uid() and is_super_admin);
$$;

-- Generic tenant policies: members read, operational roles write
do $$
declare t text;
begin
  foreach t in array array['plants','lines','suppliers','customers','products','lots','lot_links','checklist_templates',
    'inspections','measurements','ncrs','capa_actions','complaints','rmas','documents','acknowledgments','gauges','audits','competencies']
  loop
    execute format('alter table %I enable row level security', t);
    execute format('create policy %I on %I for select using (is_member(company_id))', t || '_read', t);
    execute format('create policy %I on %I for all using (has_role(company_id, %L::app_role[])) with check (has_role(company_id, %L::app_role[]))',
      t || '_write', t, '{company_admin,quality_manager,inspector,operator,customer_service}', '{company_admin,quality_manager,inspector,operator,customer_service}');
  end loop;
end $$;

alter table companies enable row level security;
create policy companies_read on companies for select using (is_member(id));
create policy companies_admin on companies for update using (has_role(id, array['company_admin']::app_role[]));

alter table memberships enable row level security;
create policy memberships_read on memberships for select using (is_member(company_id));
create policy memberships_admin on memberships for all using (has_role(company_id, array['company_admin']::app_role[]));

alter table user_plants enable row level security;
create policy user_plants_read on user_plants for select using (
  user_id = auth.uid() or exists (select 1 from plants p where p.id = plant_id and has_role(p.company_id, array['company_admin']::app_role[])));

alter table profiles enable row level security;
create policy profiles_self on profiles for all using (id = auth.uid());
create policy profiles_colleagues on profiles for select using (exists (
  select 1 from memberships a join memberships b on a.company_id = b.company_id where a.user_id = auth.uid() and b.user_id = profiles.id));

alter table notifications enable row level security;
create policy notifications_own on notifications for all using (user_id = auth.uid());

-- Customer portal: customers see only their own complaints / RMAs
create policy complaints_portal on complaints for select using (exists (select 1 from customers c where c.id = customer_id and c.portal_user_id = auth.uid()));
create policy rmas_portal on rmas for select using (exists (select 1 from customers c where c.id = customer_id and c.portal_user_id = auth.uid()));

-- Onboarding: profile + company + default plant on signup
create or replace function handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
declare cid uuid;
begin
  insert into profiles (id, full_name) values (new.id, new.raw_user_meta_data->>'full_name');
  if coalesce(new.raw_user_meta_data->>'company', '') <> '' then
    insert into companies (name, slug)
    values (new.raw_user_meta_data->>'company',
            lower(regexp_replace(new.raw_user_meta_data->>'company', '[^a-zA-Z0-9]+', '-', 'g')) || '-' || substr(new.id::text, 1, 6))
    returning id into cid;
    insert into memberships (company_id, user_id, role) values (cid, new.id, 'company_admin');
    insert into plants (company_id, name, code) values (cid, 'Main Plant', 'P1');
  end if;
  return new;
end $$;

create trigger on_auth_user_created after insert on auth.users for each row execute function handle_new_user();

-- SLA auto-calc for complaints
create or replace function set_sla() returns trigger language plpgsql as $$
begin
  new.sla_due_at := coalesce(new.sla_due_at,
    now() + make_interval(hours => coalesce((select sla_hours from customers where id = new.customer_id), 24)));
  return new;
end $$;
create trigger complaints_sla before insert on complaints for each row execute function set_sla();

-- Genealogy trace: direction 'forward' (where-used) | 'backward' (where-from)
create or replace function trace_lot(root uuid, direction text default 'forward')
returns table (lot_id uuid, depth int) language sql stable as $$
  with recursive t as (
    select root as lot_id, 0 as depth
    union
    select case when direction = 'forward' then l.child_id else l.parent_id end, t.depth + 1
    from lot_links l join t on (case when direction = 'forward' then l.parent_id else l.child_id end) = t.lot_id
    where t.depth < 20
  ) select * from t;
$$;

-- Realtime + storage (objects stored under <company_id>/...)
alter publication supabase_realtime add table inspections, ncrs, complaints, notifications;
insert into storage.buckets (id, name, public) values ('evidence', 'evidence', false), ('documents', 'documents', false) on conflict do nothing;
create policy tenant_files on storage.objects for all to authenticated
  using (bucket_id in ('evidence','documents') and is_member(((storage.foldername(name))[1])::uuid))
  with check (bucket_id in ('evidence','documents') and is_member(((storage.foldername(name))[1])::uuid));

create index on inspections (company_id, created_at desc);
create index on measurements (company_id, characteristic, measured_at);
create index on ncrs (company_id, status);
create index on complaints (company_id, status, sla_due_at);
-- NCR / CAPA additions (run after schema.sql)
alter table ncrs
  add column if not exists root_cause text,
  add column if not exists disposition text check (disposition in ('use_as_is','rework','repair','scrap','return_to_supplier')),
  add column if not exists closed_at timestamptz;
alter table capa_actions add column if not exists created_at timestamptz default now();

-- Auto number: NCR-2026-0001 per company per year
create or replace function set_ncr_number() returns trigger
language plpgsql security definer set search_path = public as $$
declare prefix text := 'NCR-' || to_char(now(), 'YYYY') || '-';
begin
  if coalesce(new.number, '') = '' then
    select prefix || lpad((coalesce(max(split_part(number, '-', 3)::int), 0) + 1)::text, 4, '0') into new.number
    from ncrs where company_id = new.company_id and number like prefix || '%';
  end if;
  return new;
end $$;
create trigger ncrs_number before insert on ncrs for each row execute function set_ncr_number();

-- In-app notification when an NCR or CAPA action is assigned
create or replace function notify_owner() returns trigger
language plpgsql security definer set search_path = public as $$
declare j jsonb := to_jsonb(new);
begin
  if new.owner_id is not null and new.owner_id <> coalesce(auth.uid(), '00000000-0000-0000-0000-000000000000')
     and (tg_op = 'INSERT' or new.owner_id is distinct from old.owner_id) then
    insert into notifications (company_id, user_id, title, body, link)
    values (new.company_id, new.owner_id,
      case when tg_table_name = 'ncrs' then 'NCR assigned to you: ' || (j->>'number') else 'CAPA action assigned to you' end,
      coalesce(j->>'title', j->>'description'),
      '/ncr/' || coalesce(j->>'ncr_id', j->>'id'));
  end if;
  return new;
end $$;
create trigger ncrs_notify after insert or update of owner_id on ncrs for each row execute function notify_owner();
create trigger capa_notify after insert or update of owner_id on capa_actions for each row execute function notify_owner();

alter publication supabase_realtime add table capa_actions;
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
-- Traceability & genealogy (run after 003_customer.sql)
-- lot_links: parent_id = consumed input (material/component), child_id = produced output
alter table lots
  add column if not exists hold boolean default false,
  add column if not exists hold_reason text,
  add column if not exists created_at timestamptz default now();

create table shipments (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references companies on delete cascade,
  lot_id uuid not null references lots on delete cascade,
  customer_id uuid not null references customers,
  qty numeric,
  reference text,
  shipped_at date default current_date
);
alter table shipments enable row level security;
create policy shipments_read on shipments for select using (is_member(company_id));
create policy shipments_write on shipments for all
  using (has_role(company_id, array['company_admin','quality_manager','inspector','operator','customer_service']::app_role[]))
  with check (has_role(company_id, array['company_admin','quality_manager','inspector','operator','customer_service']::app_role[]));

create index if not exists lot_links_child on lot_links (child_id);
create index if not exists shipments_lot on shipments (lot_id);
create index if not exists lots_supplier_lot on lots (company_id, supplier_lot);

-- Full genealogy around a lot: backward (negative depth) and forward (positive depth)
create or replace function trace_graph(root uuid) returns jsonb
language sql stable as $$
  with recursive
  up as (
    select root as id, 0 as depth
    union
    select l.parent_id, up.depth - 1 from lot_links l join up on l.child_id = up.id where up.depth > -15
  ),
  down as (
    select root as id, 0 as depth
    union
    select l.child_id, down.depth + 1 from lot_links l join down on l.parent_id = down.id where down.depth < 15
  ),
  ids as (
    select id, case when min(depth) < 0 then min(depth) else max(depth) end as depth
    from (select * from up union all select * from down) x group by id
  )
  select jsonb_build_object(
    'nodes', coalesce((
      select jsonb_agg(jsonb_build_object(
        'id', l.id, 'code', l.code, 'kind', l.kind, 'qty', l.qty, 'depth', ids.depth, 'hold', l.hold,
        'supplier_lot', l.supplier_lot, 'supplier', s.name, 'product', p.name, 'produced_at', l.produced_at,
        'inspections', (select count(*) from inspections i where i.lot_id = l.id),
        'failed', (select count(*) from inspections i where i.lot_id = l.id and i.passed = false),
        'ncrs', (select count(*) from ncrs n where n.lot_id = l.id),
        'complaints', (select count(*) from complaints c where c.lot_id = l.id),
        'shipments', coalesce((select jsonb_agg(jsonb_build_object('customer', cu.name, 'qty', sh.qty, 'reference', sh.reference, 'shipped_at', sh.shipped_at))
                               from shipments sh join customers cu on cu.id = sh.customer_id where sh.lot_id = l.id), '[]'::jsonb)
      ) order by ids.depth, l.code)
      from ids join lots l on l.id = ids.id
      left join suppliers s on s.id = l.supplier_id
      left join products p on p.id = l.product_id), '[]'::jsonb),
    'edges', coalesce((
      select jsonb_agg(jsonb_build_object('from', ll.parent_id, 'to', ll.child_id, 'qty', ll.qty))
      from lot_links ll where ll.parent_id in (select id from ids) and ll.child_id in (select id from ids)), '[]'::jsonb)
  );
$$;

-- Containment: put a lot and everything made from it on hold
create or replace function hold_downstream(root uuid, reason text) returns int
language sql as $$
  with recursive down as (
    select root as id, 0 as depth
    union
    select l.child_id, down.depth + 1 from lot_links l join down on l.parent_id = down.id where down.depth < 15
  ), u as (
    update lots set hold = true, hold_reason = reason where id in (select id from down) and not hold returning 1
  )
  select count(*)::int from u;
$$;
-- Supplier Quality (run after 004_trace.sql)
alter table suppliers
  add column if not exists email text,
  add column if not exists category text,
  add column if not exists status text default 'approved' check (status in ('approved','conditional','probation','disqualified')),
  add column if not exists cert_expiry date,
  add column if not exists created_at timestamptz default now();

-- Certificates of Analysis / Conformance (files live in the "documents" bucket under <company_id>/coa/)
create table coas (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references companies on delete cascade,
  supplier_id uuid not null references suppliers on delete cascade,
  lot_id uuid references lots on delete set null,
  file_path text,
  file_name text,
  values jsonb default '[]',
  notes text,
  status text default 'pending' check (status in ('pending','accepted','rejected')),
  reviewed_by uuid references auth.users,
  reviewed_at timestamptz,
  created_at timestamptz default now()
);
create index on coas (company_id, status);
create index on coas (supplier_id, created_at desc);

alter table coas enable row level security;
create policy coas_read on coas for select using (is_member(company_id));
create policy coas_write on coas for all
  using (has_role(company_id, array['company_admin','quality_manager','inspector','operator']::app_role[]))
  with check (has_role(company_id, array['company_admin','quality_manager','inspector','operator']::app_role[]));
-- Document Control + portal additions (run after 005_supplier.sql)
-- documents.status: draft = never approved, open = effective, cancelled = retired
alter table documents
  add column if not exists description text,
  add column if not exists owner_id uuid references auth.users,
  add column if not exists audience app_role[] default '{}',
  add column if not exists review_months int default 12,
  add column if not exists share_with_customers boolean default false,
  add column if not exists created_at timestamptz default now();
alter table documents alter column version set default 0;
create unique index if not exists documents_code on documents (company_id, code);

create table document_versions (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references companies on delete cascade,
  document_id uuid not null references documents on delete cascade,
  version int not null,
  file_path text not null,
  file_name text,
  change_note text,
  status text default 'pending_review' check (status in ('draft','pending_review','approved','rejected','obsolete')),
  created_by uuid references auth.users default auth.uid(),
  created_at timestamptz default now(),
  approved_by uuid references auth.users,
  approved_at timestamptz,
  unique (document_id, version)
);
alter table document_versions enable row level security;
create policy document_versions_read on document_versions for select using (is_member(company_id));
create policy document_versions_write on document_versions for insert
  with check (has_role(company_id, array['company_admin','quality_manager','inspector','operator','customer_service']::app_role[]) and status in ('draft','pending_review'));

-- Acknowledgments are per version; anyone in the company can acknowledge for themselves
alter table acknowledgments add column if not exists version int not null default 1;
alter table acknowledgments drop constraint if exists acknowledgments_pkey;
alter table acknowledgments add primary key (document_id, user_id, version);
create policy acknowledgments_self on acknowledgments for insert with check (user_id = auth.uid() and is_member(company_id));

-- Approval is restricted to quality managers / admins and is atomic
create or replace function review_document_version(vid uuid, approve boolean) returns void
language plpgsql security definer set search_path = public as $$
declare v document_versions;
begin
  select * into v from document_versions where id = vid;
  if v.id is null or not has_role(v.company_id, array['company_admin','quality_manager']::app_role[]) then
    raise exception 'Only quality managers can approve documents';
  end if;
  if v.status <> 'pending_review' then raise exception 'This revision is not awaiting approval'; end if;
  if approve then
    update document_versions set status = 'obsolete' where document_id = v.document_id and status = 'approved';
    update document_versions set status = 'approved', approved_by = auth.uid(), approved_at = now() where id = vid;
    update documents set version = v.version, file_path = v.file_path, status = 'open', approved_by = auth.uid(), effective_at = now() where id = v.document_id;
  else
    update document_versions set status = 'rejected', approved_by = auth.uid(), approved_at = now() where id = vid;
  end if;
end $$;

-- Customer portal: shared, effective documents
create policy documents_portal on documents for select using (
  share_with_customers and status = 'open'
  and exists (select 1 from customers c where c.company_id = documents.company_id and c.portal_user_id = auth.uid()));
create policy portal_shared_files on storage.objects for select to authenticated using (
  bucket_id = 'documents' and exists (
    select 1 from documents d join customers c on c.company_id = d.company_id
    where d.file_path = objects.name and d.share_with_customers and d.status = 'open' and c.portal_user_id = auth.uid()));

-- Complaint attachments: evidence/<company_id>/complaints/<complaint_id>/<file>
create policy portal_complaint_files_read on storage.objects for select to authenticated using (
  bucket_id = 'evidence' and (storage.foldername(name))[2] = 'complaints'
  and exists (select 1 from complaints c where c.id::text = (storage.foldername(name))[3] and c.company_id::text = (storage.foldername(name))[1] and is_portal_customer(c.customer_id)));
create policy portal_complaint_files_insert on storage.objects for insert to authenticated with check (
  bucket_id = 'evidence' and (storage.foldername(name))[2] = 'complaints'
  and exists (select 1 from complaints c where c.id::text = (storage.foldername(name))[3] and c.company_id::text = (storage.foldername(name))[1] and is_portal_customer(c.customer_id)));
-- Calibration & gauge management (run after 006_documents.sql)
alter table gauges
  add column if not exists type text,
  add column if not exists serial text,
  add column if not exists manufacturer text,
  add column if not exists location text,
  add column if not exists plant_id uuid references plants on delete set null,
  add column if not exists owner_id uuid references auth.users,
  add column if not exists range text,
  add column if not exists resolution text,
  add column if not exists tolerance numeric,
  add column if not exists external boolean default false,
  add column if not exists status text default 'in_service' check (status in ('in_service','quarantine','out_of_service','lost','retired')),
  add column if not exists created_at timestamptz default now();
create unique index if not exists gauges_code on gauges (company_id, code);

create table calibration_records (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references companies on delete cascade,
  gauge_id uuid not null references gauges on delete cascade,
  calibrated_at date not null default current_date,
  performed_by text,
  result text not null check (result in ('pass','adjusted','fail')),
  points jsonb default '[]',      -- [{ nominal, as_found, as_left, tolerance }]
  certificate_path text,
  notes text,
  next_due date,
  created_by uuid references auth.users default auth.uid(),
  created_at timestamptz default now()
);
create index on calibration_records (gauge_id, calibrated_at desc);
alter table calibration_records enable row level security;
create policy calibration_records_read on calibration_records for select using (is_member(company_id));
create policy calibration_records_write on calibration_records for insert
  with check (has_role(company_id, array['company_admin','quality_manager','inspector']::app_role[]));

-- Recording a calibration rolls the due date and quarantines failed gauges
create or replace function apply_calibration() returns trigger
language plpgsql security definer set search_path = public as $$
declare g gauges;
begin
  select * into g from gauges where id = new.gauge_id;
  new.next_due := coalesce(new.next_due, new.calibrated_at + g.interval_days);
  update gauges set
    last_calibrated = new.calibrated_at,
    next_due = new.next_due,
    status = case when new.result = 'fail' then 'quarantine' when status = 'quarantine' then 'in_service' else status end
  where id = new.gauge_id;
  return new;
end $$;
create trigger calibration_apply before insert on calibration_records for each row execute function apply_calibration();

-- Which gauges were used on an inspection (for out-of-tolerance impact analysis)
alter table inspections add column if not exists gauge_ids uuid[] default '{}';
create index if not exists inspections_gauges on inspections using gin (gauge_ids);
-- Audit management (run after 007_calibration.sql)
-- audits.status: open = planned, in_progress = fieldwork, pending_review = reporting, closed, cancelled
alter table audits
  add column if not exists number text,
  add column if not exists type text default 'internal' check (type in ('internal','process','product','supplier','customer','certification')),
  add column if not exists scope text,
  add column if not exists area text,
  add column if not exists plant_id uuid references plants on delete set null,
  add column if not exists supplier_id uuid references suppliers on delete set null,
  add column if not exists auditee text,
  add column if not exists checklist jsonb default '[]',
  add column if not exists summary text,
  add column if not exists completed_at timestamptz,
  add column if not exists created_at timestamptz default now();
create trigger audits_number before insert on audits for each row execute function set_doc_number('AUD');

create table audit_findings (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references companies on delete cascade,
  audit_id uuid not null references audits on delete cascade,
  question_id text,
  clause text,
  kind text not null check (kind in ('major','minor','observation','ofi')),
  description text not null,
  owner_id uuid references auth.users,
  due_date date,
  status text default 'open' check (status in ('open','closed')),
  closure_notes text,
  ncr_id uuid references ncrs on delete set null,
  closed_at timestamptz,
  created_at timestamptz default now()
);
create index on audit_findings (audit_id);
alter table audit_findings enable row level security;
create policy audit_findings_read on audit_findings for select using (is_member(company_id));
create policy audit_findings_write on audit_findings for all
  using (has_role(company_id, array['company_admin','quality_manager','auditor','inspector']::app_role[]))
  with check (has_role(company_id, array['company_admin','quality_manager','auditor','inspector']::app_role[]));

-- Auditors may plan and conduct audits
create policy audits_auditor on audits for all
  using (has_role(company_id, array['auditor']::app_role[])) with check (has_role(company_id, array['auditor']::app_role[]));
create policy ncrs_auditor_insert on ncrs for insert with check (has_role(company_id, array['auditor']::app_role[]));
-- Training & competency matrix (run after 008_audits.sql)
create table skills (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references companies on delete cascade,
  name text not null,
  category text,
  description text,
  required_roles app_role[] default '{}',
  required_level int default 3 check (required_level between 1 and 4),
  validity_months int,
  document_id uuid references documents on delete set null,
  created_at timestamptz default now(),
  unique (company_id, name)
);

create table user_skills (
  company_id uuid not null references companies on delete cascade,
  user_id uuid not null references auth.users on delete cascade,
  skill_id uuid not null references skills on delete cascade,
  level int not null default 0 check (level between 0 and 4),
  assessed_by uuid references auth.users default auth.uid(),
  assessed_at timestamptz default now(),
  expires_at date,
  notes text,
  primary key (user_id, skill_id)
);

create table training_records (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references companies on delete cascade,
  user_id uuid not null references auth.users on delete cascade,
  skill_id uuid references skills on delete set null,
  title text not null,
  kind text default 'on_the_job' check (kind in ('classroom','on_the_job','e_learning','external','document')),
  completed_at date default current_date,
  hours numeric,
  trainer text,
  certificate_path text,
  notes text,
  created_by uuid references auth.users default auth.uid(),
  created_at timestamptz default now()
);
create index on training_records (user_id, completed_at desc);

do $$
declare t text;
begin
  foreach t in array array['skills','user_skills','training_records'] loop
    execute format('alter table %I enable row level security', t);
    execute format('create policy %I on %I for select using (is_member(company_id))', t || '_read', t);
    execute format('create policy %I on %I for all using (has_role(company_id, %L::app_role[])) with check (has_role(company_id, %L::app_role[]))',
      t || '_write', t, '{company_admin,quality_manager}', '{company_admin,quality_manager}');
  end loop;
end $$;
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
-- Hourly escalations inside the database (run after 010_platform.sql)
create extension if not exists pg_cron;
select cron.unschedule(jobid) from cron.job where jobname = 'qcin-escalations';
select cron.schedule('qcin-escalations', '0 * * * *', 'select public.run_escalations()');
