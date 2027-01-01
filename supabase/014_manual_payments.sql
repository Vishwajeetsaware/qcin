-- Manual payments + owner console (run after 013_workspace.sql). Idempotent: safe to re-run.
-- No payment gateway: customers pay by UPI / bank transfer, submit their transaction reference,
-- and the owner verifies and activates from /owner. Nothing here ever activates a plan automatically.

-- Public customer ID shown in the owner console, e.g. acme-tools@QCin
alter table companies add column if not exists customer_code text unique;
update companies set customer_code = slug || '@QCin' where customer_code is null;
create or replace function set_customer_code() returns trigger language plpgsql as $$
begin
  if new.customer_code is null then new.customer_code := new.slug || '@QCin'; end if;
  return new;
end $$;
drop trigger if exists companies_customer_code on companies;
create trigger companies_customer_code before insert on companies for each row execute function set_customer_code();

-- Owner can switch a workspace off without losing its plan
alter table subscriptions drop constraint if exists subscriptions_status_check,
  add constraint subscriptions_status_check check (status in ('trialing','launch_offer','active','expired','cancelled','disabled'));

-- The 14-day upgrade lock applies to customers, not to the owner console (service role)
create or replace function guard_subscription_upgrade() returns trigger language plpgsql as $$
begin
  if coalesce(auth.jwt() ->> 'role', '') <> 'service_role'
     and old.plan = 'starter' and new.plan <> 'starter' and old.upgrade_locked_until > now() then
    raise exception 'Upgrades are available after %', old.upgrade_locked_until;
  end if;
  new.updated_at := now();
  return new;
end $$;

-- One row per "I want to pay for plan X" request
create table if not exists payment_requests (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references companies on delete cascade,
  plan text not null check (plan in ('starter','professional')),
  billing_cycle text not null check (billing_cycle in ('monthly','annual')),
  amount integer not null,                       -- INR, GST-inclusive as quoted
  reference text not null unique,                -- e.g. QCN-7KD2PX, customer adds it to the UPI/bank note
  txn_ref text,                                  -- UTR / UPI transaction ID submitted by the customer
  status text not null default 'pending' check (status in ('pending','submitted','approved','rejected')),
  owner_note text,
  created_by uuid references auth.users default auth.uid(),
  created_at timestamptz default now(),
  submitted_at timestamptz,
  decided_at timestamptz
);
create index if not exists payment_requests_company on payment_requests (company_id, created_at desc);

alter table payment_requests enable row level security;
drop policy if exists payment_requests_read on payment_requests;
create policy payment_requests_read on payment_requests for select using (is_member(company_id));
drop policy if exists payment_requests_create on payment_requests;
create policy payment_requests_create on payment_requests for insert
  with check (has_role(company_id, array['company_admin']::app_role[]) and status = 'pending' and txn_ref is null);
-- Members never update directly; submission goes through submit_payment_reference() below.

-- Customer submits the transaction reference. Only moves pending → submitted; approval is owner-only.
create or replace function submit_payment_reference(req uuid, txn text) returns void
language plpgsql security definer set search_path = public as $$
begin
  if length(trim(coalesce(txn, ''))) < 6 then raise exception 'Enter the full transaction / UTR reference'; end if;
  update payment_requests set txn_ref = trim(txn), status = 'submitted', submitted_at = now()
  where id = req and status in ('pending','submitted') and has_role(company_id, array['company_admin']::app_role[]);
  if not found then raise exception 'Payment request not found or already processed'; end if;
end $$;
revoke all on function submit_payment_reference(uuid, text) from public, anon;
grant execute on function submit_payment_reference(uuid, text) to authenticated;

-- Invoices generated from the owner console (no member access)
create table if not exists invoices (
  id uuid primary key default gen_random_uuid(),
  number text not null unique,
  company_id uuid references companies on delete set null,
  bill_to text not null,
  description text not null,
  amount integer not null,
  payment_request_id uuid references payment_requests on delete set null,
  issued_at timestamptz default now()
);
alter table invoices enable row level security;  -- no policies: service role only
