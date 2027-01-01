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
