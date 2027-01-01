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
