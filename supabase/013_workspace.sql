-- Workspace ownership, verified invitations, self-serve workspace creation, welcome emails (run after 012_billing.sql). Idempotent.
-- Guards use current_user: direct client writes run as 'authenticated'; security-definer RPCs and triggers run as the owner.

alter table companies add column if not exists owner_id uuid references auth.users on delete set null;
alter table profiles add column if not exists welcomed_at timestamptz;
alter table invitations add column if not exists expires_at timestamptz default now() + interval '14 days';

-- Backfill: the earliest-registered admin who was not invited becomes owner; existing users are not sent a welcome email
update companies c set owner_id = (
  select m.user_id from memberships m join auth.users u on u.id = m.user_id
  where m.company_id = c.id and m.role = 'company_admin'
    and not exists (select 1 from invitations i where i.company_id = c.id and i.email = lower(u.email))
  order by u.created_at limit 1)
where owner_id is null;
update profiles set welcomed_at = coalesce(welcomed_at, now());

-- Verified owner: owns the company and has a confirmed email address
create or replace function is_owner(cid uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from companies c join auth.users u on u.id = c.owner_id
    where c.id = cid and c.owner_id = auth.uid() and u.email_confirmed_at is not null);
$$;

-- Security fix: users could set is_super_admin on their own profile (profiles_self allows all writes)
create or replace function guard_profile() returns trigger language plpgsql as $$
begin
  if current_user in ('authenticated', 'anon') then
    if tg_op = 'INSERT' then new.is_super_admin := false; new.welcomed_at := null;
    else new.is_super_admin := old.is_super_admin; new.welcomed_at := old.welcomed_at; end if;
  end if;
  return new;
end $$;
drop trigger if exists profiles_guard on profiles;
create trigger profiles_guard before insert or update on profiles for each row execute function guard_profile();

-- Ownership can only change via SQL (service role / dashboard)
create or replace function guard_company_owner() returns trigger language plpgsql as $$
begin
  if current_user in ('authenticated', 'anon') and new.owner_id is distinct from old.owner_id then
    raise exception 'Workspace ownership can only be transferred by QCIN support';
  end if;
  return new;
end $$;
drop trigger if exists companies_owner_guard on companies;
create trigger companies_owner_guard before update on companies for each row execute function guard_company_owner();

-- The owner can't be removed or demoted; only the owner can grant Company Admin
create or replace function guard_membership() returns trigger language plpgsql as $$
begin
  if current_user in ('authenticated', 'anon') then
    if tg_op in ('UPDATE', 'DELETE') and exists (select 1 from companies where id = old.company_id and owner_id = old.user_id) then
      raise exception 'The workspace owner cannot be removed or have their role changed';
    end if;
    if tg_op in ('INSERT', 'UPDATE') and new.role = 'company_admin' and not is_owner(new.company_id) then
      raise exception 'Only the workspace owner can grant Company Admin';
    end if;
  end if;
  if tg_op = 'DELETE' then return old; end if;
  return new;
end $$;
drop trigger if exists memberships_guard on memberships;
create trigger memberships_guard before insert or update or delete on memberships for each row execute function guard_membership();

-- Invitations: created only through invite_member; admins may revoke
drop policy if exists invitations_admin on invitations;
drop policy if exists invitations_revoke on invitations;
create policy invitations_revoke on invitations for delete using (has_role(company_id, array['company_admin']::app_role[]));

-- Existing *verified* users are added immediately; everyone else gets a pending invitation (14 days)
create or replace function invite_member(cid uuid, addr text, r app_role) returns text
language plpgsql security definer set search_path = public as $$
declare uid uuid; e text := lower(trim(addr));
begin
  if not has_role(cid, array['company_admin']::app_role[]) then raise exception 'Only company admins can invite users'; end if;
  if r = 'super_admin' then raise exception 'Invalid role'; end if;
  if r = 'company_admin' and not is_owner(cid) then raise exception 'Only the workspace owner can invite a Company Admin'; end if;
  if e !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' then raise exception 'Enter a valid email address'; end if;
  select id into uid from auth.users where lower(email) = e and email_confirmed_at is not null;
  if uid is not null then
    if exists (select 1 from companies where id = cid and owner_id = uid) then raise exception 'That is the workspace owner'; end if;
    insert into profiles (id) values (uid) on conflict do nothing;
    insert into memberships (company_id, user_id, role) values (cid, uid, r) on conflict (company_id, user_id) do update set role = excluded.role;
    return 'added';
  end if;
  insert into invitations (company_id, email, role, invited_by, expires_at) values (cid, e, r, auth.uid(), now() + interval '14 days')
  on conflict (company_id, email) do update set role = excluded.role, accepted_at = null, invited_by = auth.uid(), expires_at = excluded.expires_at;
  return 'invited';
end $$;

-- Invitations are accepted only once the address is verified (Google, magic link, or email confirmation)
create or replace function accept_invitations(uid uuid, addr text) returns int
language plpgsql security definer set search_path = public as $$
declare n int;
begin
  insert into memberships (company_id, user_id, role)
    select company_id, uid, role from invitations
    where email = lower(addr) and accepted_at is null and (expires_at is null or expires_at > now())
  on conflict do nothing;
  get diagnostics n = row_count;
  update invitations set accepted_at = now() where email = lower(addr) and accepted_at is null and (expires_at is null or expires_at > now());
  return n;
end $$;
revoke all on function accept_invitations(uuid, text) from public, anon, authenticated;

create or replace function handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
declare cid uuid;
begin
  insert into profiles (id, full_name) values (new.id, new.raw_user_meta_data->>'full_name') on conflict (id) do nothing;
  if exists (select 1 from invitations where email = lower(new.email) and accepted_at is null and (expires_at is null or expires_at > now())) then
    if new.email_confirmed_at is not null then perform accept_invitations(new.id, new.email); end if;
  elsif coalesce(new.raw_user_meta_data->>'company', '') <> '' then
    insert into companies (name, slug, owner_id)
    values (new.raw_user_meta_data->>'company',
            lower(regexp_replace(new.raw_user_meta_data->>'company', '[^a-zA-Z0-9]+', '-', 'g')) || '-' || substr(new.id::text, 1, 6), new.id)
    returning id into cid;
    insert into memberships (company_id, user_id, role) values (cid, new.id, 'company_admin');
    insert into plants (company_id, name, code) values (cid, 'Main Plant', 'P1');
  end if;
  return new;
end $$;

create or replace function handle_user_confirmed() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if old.email_confirmed_at is null and new.email_confirmed_at is not null then perform accept_invitations(new.id, new.email); end if;
  return new;
end $$;
drop trigger if exists on_auth_user_confirmed on auth.users;
create trigger on_auth_user_confirmed after update of email_confirmed_at on auth.users for each row execute function handle_user_confirmed();

-- Self-serve workspace for users who signed in without one (e.g. Google)
create or replace function create_workspace(cname text) returns uuid
language plpgsql security definer set search_path = public as $$
declare cid uuid; n text := trim(cname);
begin
  if auth.uid() is null then raise exception 'Not signed in'; end if;
  if char_length(n) not between 2 and 80 then raise exception 'Company name must be 2–80 characters'; end if;
  if exists (select 1 from memberships where user_id = auth.uid()) then raise exception 'You already belong to a workspace'; end if;
  insert into profiles (id) values (auth.uid()) on conflict do nothing;
  insert into companies (name, slug, owner_id)
  values (n, trim(both '-' from lower(regexp_replace(n, '[^a-zA-Z0-9]+', '-', 'g'))) || '-' || substr(gen_random_uuid()::text, 1, 6), auth.uid())
  returning id into cid;
  insert into memberships (company_id, user_id, role) values (cid, auth.uid(), 'company_admin');
  insert into plants (company_id, name, code) values (cid, 'Main Plant', 'P1');
  return cid;
end $$;
revoke all on function create_workspace(text) from public, anon;
grant execute on function create_workspace(text) to authenticated;

-- Welcome email is sent once per user: true only for the first caller
create or replace function claim_welcome() returns boolean
language sql security definer set search_path = public as $$
  update profiles set welcomed_at = now() where id = auth.uid() and welcomed_at is null returning true;
$$;

drop function if exists company_members(uuid);
create function company_members(cid uuid) returns table (user_id uuid, role app_role, full_name text, email text, is_owner boolean)
language sql stable security definer set search_path = public as $$
  select m.user_id, m.role, p.full_name, u.email::text, c.owner_id = m.user_id
  from memberships m join auth.users u on u.id = m.user_id join companies c on c.id = m.company_id left join profiles p on p.id = m.user_id
  where m.company_id = cid and is_member(cid)
  order by c.owner_id = m.user_id desc, p.full_name nulls last;
$$;
