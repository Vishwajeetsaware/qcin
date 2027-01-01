-- My Plans: a signed-in user sees their approved (paid) Business Helper orders,
-- matched on their confirmed account email. bh_orders itself stays RLS-locked.
create index if not exists bh_orders_email on bh_orders (lower(email), status);

create or replace function public.my_bh_orders()
returns table (item_id text, item_kind text, amount integer, reference text, access_token text, decided_at timestamptz)
language sql stable security definer set search_path = public as $$
  select o.item_id, o.item_kind, o.amount, o.reference, o.access_token, o.decided_at
  from bh_orders o
  join auth.users u on u.id = auth.uid() and u.email_confirmed_at is not null
  where o.status = 'paid' and lower(o.email) = lower(u.email)
  order by o.decided_at desc nulls last;
$$;

revoke all on function public.my_bh_orders() from public, anon;
grant execute on function public.my_bh_orders() to authenticated;

notify pgrst, 'reload schema';
