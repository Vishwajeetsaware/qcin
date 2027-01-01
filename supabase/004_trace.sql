-- Traceability & genealogy (run after 003_customer.sql)
-- lot_links: parent_id = consumed input (material/component), child_id = produced output
alter table lots
  add column if not exists hold boolean default false,
  add column if not exists hold_reason text,
  add column if not exists created_at timestamptz default now();

create table shipments (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references companies on delete cascade,
  lot_id uuid not null references lots on delete cascade,
  customer_id uuid not null references customers,
  qty numeric,
  reference text,
  shipped_at date default current_date
);
alter table shipments enable row level security;
create policy shipments_read on shipments for select using (is_member(company_id));
create policy shipments_write on shipments for all
  using (has_role(company_id, array['company_admin','quality_manager','inspector','operator','customer_service']::app_role[]))
  with check (has_role(company_id, array['company_admin','quality_manager','inspector','operator','customer_service']::app_role[]));

create index if not exists lot_links_child on lot_links (child_id);
create index if not exists shipments_lot on shipments (lot_id);
create index if not exists lots_supplier_lot on lots (company_id, supplier_lot);

-- Full genealogy around a lot: backward (negative depth) and forward (positive depth)
create or replace function trace_graph(root uuid) returns jsonb
language sql stable as $$
  with recursive
  up as (
    select root as id, 0 as depth
    union
    select l.parent_id, up.depth - 1 from lot_links l join up on l.child_id = up.id where up.depth > -15
  ),
  down as (
    select root as id, 0 as depth
    union
    select l.child_id, down.depth + 1 from lot_links l join down on l.parent_id = down.id where down.depth < 15
  ),
  ids as (
    select id, case when min(depth) < 0 then min(depth) else max(depth) end as depth
    from (select * from up union all select * from down) x group by id
  )
  select jsonb_build_object(
    'nodes', coalesce((
      select jsonb_agg(jsonb_build_object(
        'id', l.id, 'code', l.code, 'kind', l.kind, 'qty', l.qty, 'depth', ids.depth, 'hold', l.hold,
        'supplier_lot', l.supplier_lot, 'supplier', s.name, 'product', p.name, 'produced_at', l.produced_at,
        'inspections', (select count(*) from inspections i where i.lot_id = l.id),
        'failed', (select count(*) from inspections i where i.lot_id = l.id and i.passed = false),
        'ncrs', (select count(*) from ncrs n where n.lot_id = l.id),
        'complaints', (select count(*) from complaints c where c.lot_id = l.id),
        'shipments', coalesce((select jsonb_agg(jsonb_build_object('customer', cu.name, 'qty', sh.qty, 'reference', sh.reference, 'shipped_at', sh.shipped_at))
                               from shipments sh join customers cu on cu.id = sh.customer_id where sh.lot_id = l.id), '[]'::jsonb)
      ) order by ids.depth, l.code)
      from ids join lots l on l.id = ids.id
      left join suppliers s on s.id = l.supplier_id
      left join products p on p.id = l.product_id), '[]'::jsonb),
    'edges', coalesce((
      select jsonb_agg(jsonb_build_object('from', ll.parent_id, 'to', ll.child_id, 'qty', ll.qty))
      from lot_links ll where ll.parent_id in (select id from ids) and ll.child_id in (select id from ids)), '[]'::jsonb)
  );
$$;

-- Containment: put a lot and everything made from it on hold
create or replace function hold_downstream(root uuid, reason text) returns int
language sql as $$
  with recursive down as (
    select root as id, 0 as depth
    union
    select l.child_id, down.depth + 1 from lot_links l join down on l.parent_id = down.id where down.depth < 15
  ), u as (
    update lots set hold = true, hold_reason = reason where id in (select id from down) and not hold returning 1
  )
  select count(*)::int from u;
$$;
