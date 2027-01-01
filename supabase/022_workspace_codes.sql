-- Restores create_workspace (missing from the schema cache) and adds invite codes:
-- each invitation gets a code like ACME-MFG-482913 that is emailed and can be entered on the "Create workspace" screen.

-- Workspace owner column (from 013_workspace.sql, missing when only ALL_IN_ONE.sql was run)
alter table companies add column if not exists owner_id uuid references auth.users on delete set null;
update companies c set owner_id = (select m.user_id from memberships m where m.company_id = c.id and m.role = 'company_admin' limit 1) where owner_id is null;

create or replace function public.create_workspace(cname text) returns uuid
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
revoke all on function public.create_workspace(text) from public, anon;
grant execute on function public.create_workspace(text) to authenticated;

-- Invite codes (columns added defensively in case only ALL_IN_ONE.sql was run)
alter table invitations add column if not exists accepted_at timestamptz, add column if not exists expires_at timestamptz, add column if not exists invited_by uuid;
alter table invitations add column if not exists code text;
create unique index if not exists invitations_code on invitations (code);

create or replace function public.set_invite_code() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if new.code is null or tg_op = 'UPDATE' then
    select upper(trim(both '-' from regexp_replace(left(c.name, 20), '[^a-zA-Z0-9]+', '-', 'g'))) || '-' || lpad((floor(random() * 1000000))::int::text, 6, '0')
      into new.code from companies c where c.id = new.company_id;
  end if;
  return new;
end $$;
drop trigger if exists invitations_code on invitations;
create trigger invitations_code before insert or update of role, expires_at on invitations
  for each row execute function public.set_invite_code();
update invitations set expires_at = expires_at where code is null; -- backfill codes

-- Join a workspace with an invite code (any signed-in user holding the code)
create or replace function public.join_workspace(invite_code text) returns uuid
language plpgsql security definer set search_path = public as $$
declare inv invitations%rowtype;
begin
  if auth.uid() is null then raise exception 'Not signed in'; end if;
  select * into inv from invitations
    where code = upper(trim(invite_code)) and accepted_at is null and (expires_at is null or expires_at > now());
  if not found then raise exception 'Invalid or expired invite code'; end if;
  insert into profiles (id) values (auth.uid()) on conflict do nothing;
  insert into memberships (company_id, user_id, role) values (inv.company_id, auth.uid(), inv.role) on conflict do nothing;
  update invitations set accepted_at = now() where id = inv.id;
  return inv.company_id;
end $$;
revoke all on function public.join_workspace(text) from public, anon;
grant execute on function public.join_workspace(text) to authenticated;

notify pgrst, 'reload schema';
