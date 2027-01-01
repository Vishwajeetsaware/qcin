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
