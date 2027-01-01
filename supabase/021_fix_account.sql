-- 1) DIAGNOSE (run alone first, read the output)
select u.id, u.email, u.email_confirmed_at,
  (select count(*) from memberships m where m.user_id = u.id) as memberships,
  (select string_agg(o.reference || ':' || o.status || ':' || coalesce(o.user_id::text,'-'), ', ') from bh_orders o where lower(o.email) = lower(u.email)) as bh_orders,
  (select string_agg(p.reference || ':' || p.status, ', ') from payment_requests p join memberships m on m.company_id = p.company_id where m.user_id = u.id) as plan_payments
from auth.users u where lower(u.email) = 'vishwajeet17saware@gmail.com';

-- 2) memberships must be readable by the member, otherwise the dashboard always shows "Create workspace"
--    and create_workspace fails with "You already belong to a workspace"
alter table memberships enable row level security;
drop policy if exists memberships_self_read on memberships;
create policy memberships_self_read on memberships for select to authenticated using (user_id = auth.uid());

-- 3) Link this account's orders to the user, and confirm the email (owner-verified buyer)
update auth.users set email_confirmed_at = coalesce(email_confirmed_at, now()) where lower(email) = 'vishwajeet17saware@gmail.com';
update bh_orders o set user_id = u.id from auth.users u
  where lower(u.email) = 'vishwajeet17saware@gmail.com' and lower(o.email) = lower(u.email) and o.user_id is null;

-- 4) OPTIONAL manual approval if the owner button still fails: mark this buyer's submitted orders paid
-- update bh_orders set status = 'paid', decided_at = now()
--   where lower(email) = 'vishwajeet17saware@gmail.com' and status = 'pending_verification';

notify pgrst, 'reload schema';
