-- Web Push notifications (run after 016_reliable_alerts.sql). Idempotent.
-- Free alternative to WhatsApp: alerts pop up on phones / desktops where the user enabled push (QCIN does not need to be open).
-- Sent by /api/jobs with VAPID keys (env). Two sources:
--   1) every in-app notification (assignments, overdue, escalations…) → pushed to that user's devices
--   2) quality alert events (new NCR, failed inspection, complaint, SLA breach) → pushed to Founder / Plant Manager / Quality Manager

create table if not exists push_subscriptions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users on delete cascade default auth.uid(),
  endpoint text not null unique,
  p256dh text not null,
  auth text not null,
  user_agent text,
  created_at timestamptz default now()
);
alter table push_subscriptions enable row level security;
drop policy if exists push_own on push_subscriptions;
create policy push_own on push_subscriptions for all using (user_id = auth.uid()) with check (user_id = auth.uid());

alter table notifications add column if not exists pushed_at timestamptz;
update notifications set pushed_at = now() where pushed_at is null; -- don't push history

-- New notifications → wake the job runner (statement-level: one kick per insert batch)
create or replace function kick_jobs_trigger() returns trigger language plpgsql security definer set search_path = public as $$
begin
  perform kick_jobs();
  return null;
end $$;
drop trigger if exists notifications_kick on notifications;
create trigger notifications_kick after insert on notifications for each statement execute function kick_jobs_trigger();

-- Queue every quality event, even for companies without integrations, so push alerts work out of the box
create or replace function dispatch_event(cid uuid, ev text, title text, link text, data jsonb) returns void
language plpgsql security definer set search_path = public as $$
begin
  insert into event_outbox (company_id, event, title, link, payload) values (cid, ev, title, link, coalesce(data, '{}'));
  perform kick_jobs();
exception when others then raise warning 'dispatch_event failed: %', sqlerrm;
end $$;
revoke all on function dispatch_event(uuid, text, text, text, jsonb) from public, anon, authenticated;
