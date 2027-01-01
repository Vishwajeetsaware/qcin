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
