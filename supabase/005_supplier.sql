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
