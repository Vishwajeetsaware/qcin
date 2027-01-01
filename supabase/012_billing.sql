-- Subscriptions (run after 011_cron.sql). Idempotent: safe to re-run, also over the earlier draft of this file.
-- No payment processing: Instamojo is pending verification, so plan changes are made manually by an admin (SQL / dashboard).
-- Rules: every new company starts on Starter; upgrades are blocked for the first 14 days;
-- companies registering before the launch-offer deadline get Starter free for 2 months, otherwise a 14-day free trial.

create table if not exists subscriptions (
  company_id uuid primary key references companies on delete cascade,
  plan text not null default 'starter',
  status text not null default 'trialing',
  billing_cycle text,
  trial_ends_at timestamptz,
  current_period_end timestamptz,
  updated_at timestamptz default now()
);
alter table subscriptions
  add column if not exists free_until timestamptz,
  add column if not exists upgrade_locked_until timestamptz,
  add column if not exists created_at timestamptz default now();
alter table subscriptions alter column plan set default 'starter';
update subscriptions set plan = 'starter' where plan = 'trial';  -- from the earlier draft
alter table subscriptions drop constraint if exists subscriptions_plan_check,
  add constraint subscriptions_plan_check check (plan in ('starter','professional','enterprise'));
alter table subscriptions drop constraint if exists subscriptions_status_check,
  add constraint subscriptions_status_check check (status in ('trialing','launch_offer','active','expired','cancelled'));
alter table subscriptions drop constraint if exists subscriptions_billing_cycle_check,
  add constraint subscriptions_billing_cycle_check check (billing_cycle is null or billing_cycle in ('monthly','annual'));

-- Read-only for members; no insert/update/delete policies, so only the service role / SQL editor can change plans
alter table subscriptions enable row level security;
drop policy if exists subscriptions_read on subscriptions;
create policy subscriptions_read on subscriptions for select using (is_member(company_id));

-- Launch offer deadline (keep in sync with LAUNCH_OFFER_ENDS in lib/pricing.ts)
create or replace function launch_offer_active() returns boolean language sql stable as $$
  select now() < timestamptz '2026-11-10 00:00:00+05:30' $$;

create or replace function create_company_subscription() returns trigger
language plpgsql security definer set search_path = public as $$
declare offer boolean := launch_offer_active();
begin
  insert into subscriptions (company_id, plan, status, trial_ends_at, free_until, upgrade_locked_until)
  values (new.id, 'starter', case when offer then 'launch_offer' else 'trialing' end, now() + interval '14 days',
          now() + case when offer then interval '2 months' else interval '14 days' end, now() + interval '14 days')
  on conflict do nothing;
  return new;
end $$;
drop trigger if exists companies_subscription on companies;
create trigger companies_subscription after insert on companies for each row execute function create_company_subscription();

-- Backfill companies that have no subscription yet (same rules, counted from today)
insert into subscriptions (company_id, plan, status, trial_ends_at, free_until, upgrade_locked_until)
select id, 'starter', case when launch_offer_active() then 'launch_offer' else 'trialing' end, now() + interval '14 days',
       now() + case when launch_offer_active() then interval '2 months' else interval '14 days' end, now() + interval '14 days'
from companies on conflict do nothing;

-- Guard: no upgrade away from Starter during the first 14 days, even by mistake from the dashboard
create or replace function guard_subscription_upgrade() returns trigger language plpgsql as $$
begin
  if old.plan = 'starter' and new.plan <> 'starter' and old.upgrade_locked_until > now() then
    raise exception 'Upgrades are available after %', old.upgrade_locked_until;
  end if;
  new.updated_at := now();
  return new;
end $$;
drop trigger if exists subscriptions_guard on subscriptions;
create trigger subscriptions_guard before update on subscriptions for each row execute function guard_subscription_upgrade();

-- The earlier draft created a payment-activation function; payments are not live, so remove it (no data is touched).
drop function if exists activate_payment(text, text, jsonb);
