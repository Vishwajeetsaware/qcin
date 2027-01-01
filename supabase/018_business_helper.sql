-- Business Helper: digital-product / service orders with manual UPI verification (run after 017_web_push.sql). Idempotent.
-- Independent of the manufacturing product (no link to companies/subscriptions).
-- Both tables have RLS ON and NO policies: only the server (service role) can read or write them.
-- Buyers reach their order through an unguessable access token; the owner verifies payments in /owner.

create table if not exists bh_orders (
  id uuid primary key default gen_random_uuid(),
  reference text not null unique,                -- QCN-XXXXXX, shown in the UPI note
  access_token text not null unique,             -- 64 hex chars, the buyer's private order link
  item_id text not null,                         -- id from lib/business-helper.ts (validated on the server)
  item_kind text not null check (item_kind in ('product','service')),
  amount integer not null check (amount > 0),    -- INR, always taken from the server-side catalogue
  name text not null,
  email text not null,
  phone text,
  notes text,
  txn_ref text,
  screenshot_path text,                          -- private storage path (bucket bh-evidence)
  status text not null default 'pending_payment'
    check (status in ('pending_payment','pending_verification','paid','rejected')),
  owner_note text,
  created_at timestamptz default now(),
  submitted_at timestamptz,
  decided_at timestamptz
);
create index if not exists bh_orders_status on bh_orders (status, created_at desc);
alter table bh_orders enable row level security;

create table if not exists bh_enquiries (
  id uuid primary key default gen_random_uuid(),
  service_id text not null,
  name text not null,
  email text not null,
  phone text,
  message text not null,
  created_at timestamptz default now()
);
alter table bh_enquiries enable row level security;

-- Private bucket for payment screenshots (no storage policies → service role only)
insert into storage.buckets (id, name, public) values ('bh-evidence', 'bh-evidence', false) on conflict do nothing;
