-- NCR / CAPA additions (run after schema.sql)
alter table ncrs
  add column if not exists root_cause text,
  add column if not exists disposition text check (disposition in ('use_as_is','rework','repair','scrap','return_to_supplier')),
  add column if not exists closed_at timestamptz;
alter table capa_actions add column if not exists created_at timestamptz default now();

-- Auto number: NCR-2026-0001 per company per year
create or replace function set_ncr_number() returns trigger
language plpgsql security definer set search_path = public as $$
declare prefix text := 'NCR-' || to_char(now(), 'YYYY') || '-';
begin
  if coalesce(new.number, '') = '' then
    select prefix || lpad((coalesce(max(split_part(number, '-', 3)::int), 0) + 1)::text, 4, '0') into new.number
    from ncrs where company_id = new.company_id and number like prefix || '%';
  end if;
  return new;
end $$;
create trigger ncrs_number before insert on ncrs for each row execute function set_ncr_number();

-- In-app notification when an NCR or CAPA action is assigned
create or replace function notify_owner() returns trigger
language plpgsql security definer set search_path = public as $$
declare j jsonb := to_jsonb(new);
begin
  if new.owner_id is not null and new.owner_id <> coalesce(auth.uid(), '00000000-0000-0000-0000-000000000000')
     and (tg_op = 'INSERT' or new.owner_id is distinct from old.owner_id) then
    insert into notifications (company_id, user_id, title, body, link)
    values (new.company_id, new.owner_id,
      case when tg_table_name = 'ncrs' then 'NCR assigned to you: ' || (j->>'number') else 'CAPA action assigned to you' end,
      coalesce(j->>'title', j->>'description'),
      '/ncr/' || coalesce(j->>'ncr_id', j->>'id'));
  end if;
  return new;
end $$;
create trigger ncrs_notify after insert or update of owner_id on ncrs for each row execute function notify_owner();
create trigger capa_notify after insert or update of owner_id on capa_actions for each row execute function notify_owner();

alter publication supabase_realtime add table capa_actions;
