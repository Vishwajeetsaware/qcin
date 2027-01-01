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
