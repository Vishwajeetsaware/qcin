-- Link Business Helper orders to the buyer's account; My Plans matches on user id OR confirmed email.
alter table bh_orders add column if not exists user_id uuid references auth.users(id) on delete set null;
create index if not exists bh_orders_user on bh_orders (user_id, status);

create or replace function public.my_bh_orders()
returns table (item_id text, item_kind text, amount integer, reference text, access_token text, decided_at timestamptz)
language sql stable security definer set search_path = public as $$
  select o.item_id, o.item_kind, o.amount, o.reference, o.access_token, o.decided_at
  from bh_orders o, auth.users u
  where u.id = auth.uid() and o.status = 'paid'
    and (o.user_id = u.id or (u.email_confirmed_at is not null and lower(o.email) = lower(u.email)))
  order by o.decided_at desc nulls last;
$$;
revoke all on function public.my_bh_orders() from public, anon;
grant execute on function public.my_bh_orders() to authenticated;

-- Backfill: link existing orders to accounts with the same email
update bh_orders o set user_id = u.id from auth.users u where o.user_id is null and lower(o.email) = lower(u.email);

notify pgrst, 'reload schema';
