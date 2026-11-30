-- =====================================================================
--  Phamily Christmas Dinner 2026 — Supabase schema
--  Run this whole file once in the Supabase SQL editor (it is safe to
--  re-run: every statement is idempotent).
--
--  Then set the host PIN (never put it in client code):
--    select vault.create_secret('your-pin-here', 'host_pin');
--  To change it later:
--    select vault.update_secret(
--      (select id from vault.secrets where name = 'host_pin'), 'new-pin');
-- =====================================================================

-- ---------------------------------------------------------------------
-- Tables
-- ---------------------------------------------------------------------

create table if not exists public.event_details (
  id               smallint primary key default 1 check (id = 1),
  title            text not null default 'Phamily Christmas Dinner 2026'
                     check (char_length(title) between 1 and 80),
  event_date       date not null default date '2026-12-25',
  event_time       text not null default 'TBC' check (char_length(event_time) <= 60),
  venue            text not null default 'TBC' check (char_length(venue) <= 120),
  host_note        text not null default 'Bring your dish ready to serve, plus a serving spoon.'
                     check (char_length(host_note) <= 280),
  category_targets jsonb not null default
                     '{"starters":3,"mains":3,"sides":4,"desserts":3,"drinks":3}'::jsonb,
  updated_at       timestamptz not null default now()
);

create table if not exists public.dishes (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null default auth.uid(),
  guest_name  text not null check (char_length(btrim(guest_name)) between 1 and 40),
  dish_name   text not null check (char_length(btrim(dish_name)) between 1 and 60),
  category    text not null
                check (category in ('starters','mains','sides','desserts','drinks')),
  tags        text[] not null default '{}'
                check (tags <@ array['vegetarian','vegan','gluten_free','dairy_free',
                                     'contains_nuts','contains_alcohol']::text[]),
  notes       text not null default '' check (char_length(notes) <= 140),
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

create table if not exists public.rsvps (
  id            uuid primary key default gen_random_uuid(),
  user_id       uuid not null default auth.uid(),
  name          text not null check (char_length(btrim(name)) between 1 and 40),
  status        text not null default 'coming' check (status in ('coming','maybe','no')),
  extra_people  smallint not null default 0 check (extra_people between 0 and 6),
  dietary       text not null default '' check (char_length(dietary) <= 140),
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now(),
  constraint rsvps_one_per_guest unique (user_id)
);

-- Anonymous users who unlocked host mode with the PIN.
create table if not exists public.hosts (
  user_id     uuid primary key,
  created_at  timestamptz not null default now()
);

-- Device-recovery codes. Only a SHA-256 hash of each code is stored.
create table if not exists public.recovery_codes (
  id            uuid primary key default gen_random_uuid(),
  code_hash     text not null unique,
  user_id       uuid not null,
  created_at    timestamptz not null default now(),
  last_used_at  timestamptz
);

-- Failed PIN attempts, for rate limiting verify_host_pin.
create table if not exists public.host_pin_attempts (
  id            bigserial primary key,
  user_id       uuid,
  attempted_at  timestamptz not null default now()
);

-- ---------------------------------------------------------------------
-- Indexes
-- ---------------------------------------------------------------------

create index if not exists dishes_user_id_idx        on public.dishes (user_id);
create index if not exists dishes_category_idx       on public.dishes (category);
create index if not exists dishes_created_at_idx     on public.dishes (created_at);
create index if not exists rsvps_created_at_idx      on public.rsvps (created_at);
create index if not exists recovery_codes_user_idx   on public.recovery_codes (user_id);
create index if not exists host_pin_attempts_at_idx  on public.host_pin_attempts (attempted_at);

-- ---------------------------------------------------------------------
-- updated_at trigger
-- ---------------------------------------------------------------------

create or replace function public.touch_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

drop trigger if exists dishes_touch on public.dishes;
create trigger dishes_touch before update on public.dishes
  for each row execute function public.touch_updated_at();

drop trigger if exists rsvps_touch on public.rsvps;
create trigger rsvps_touch before update on public.rsvps
  for each row execute function public.touch_updated_at();

drop trigger if exists event_details_touch on public.event_details;
create trigger event_details_touch before update on public.event_details
  for each row execute function public.touch_updated_at();

-- ---------------------------------------------------------------------
-- Helper: is the current user a host?
-- security definer so RLS policies can consult the hosts table.
-- ---------------------------------------------------------------------

create or replace function public.is_host()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (select 1 from public.hosts h where h.user_id = auth.uid());
$$;

-- ---------------------------------------------------------------------
-- Row Level Security
-- ---------------------------------------------------------------------

alter table public.event_details     enable row level security;
alter table public.dishes            enable row level security;
alter table public.rsvps             enable row level security;
alter table public.hosts             enable row level security;
alter table public.recovery_codes    enable row level security;
alter table public.host_pin_attempts enable row level security;

-- event_details: everyone reads, only hosts update.
drop policy if exists "event readable by all"   on public.event_details;
drop policy if exists "event editable by hosts" on public.event_details;
create policy "event readable by all" on public.event_details
  for select to anon, authenticated using (true);
create policy "event editable by hosts" on public.event_details
  for update to authenticated
  using (public.is_host()) with check (public.is_host());

-- dishes
drop policy if exists "dishes readable by all"     on public.dishes;
drop policy if exists "dishes insert own"          on public.dishes;
drop policy if exists "dishes update own or host"  on public.dishes;
drop policy if exists "dishes delete own or host"  on public.dishes;
create policy "dishes readable by all" on public.dishes
  for select to anon, authenticated using (true);
create policy "dishes insert own" on public.dishes
  for insert to authenticated with check (user_id = auth.uid());
create policy "dishes update own or host" on public.dishes
  for update to authenticated
  using (user_id = auth.uid() or public.is_host())
  with check (user_id = auth.uid() or public.is_host());
create policy "dishes delete own or host" on public.dishes
  for delete to authenticated
  using (user_id = auth.uid() or public.is_host());

-- rsvps
drop policy if exists "rsvps readable by all"     on public.rsvps;
drop policy if exists "rsvps insert own"          on public.rsvps;
drop policy if exists "rsvps update own or host"  on public.rsvps;
drop policy if exists "rsvps delete own or host"  on public.rsvps;
create policy "rsvps readable by all" on public.rsvps
  for select to anon, authenticated using (true);
create policy "rsvps insert own" on public.rsvps
  for insert to authenticated with check (user_id = auth.uid());
create policy "rsvps update own or host" on public.rsvps
  for update to authenticated
  using (user_id = auth.uid() or public.is_host())
  with check (user_id = auth.uid() or public.is_host());
create policy "rsvps delete own or host" on public.rsvps
  for delete to authenticated
  using (user_id = auth.uid() or public.is_host());

-- hosts: you can see (and drop) only your own host row. Rows are only
-- ever created by verify_host_pin().
drop policy if exists "hosts see self"   on public.hosts;
drop policy if exists "hosts leave self" on public.hosts;
create policy "hosts see self" on public.hosts
  for select to authenticated using (user_id = auth.uid());
create policy "hosts leave self" on public.hosts
  for delete to authenticated using (user_id = auth.uid());

-- recovery_codes and host_pin_attempts: no policies = no direct access.
-- They are only touched by the security-definer functions below.

-- ---------------------------------------------------------------------
-- Grants (explicit, so the schema works even if default grants change)
-- ---------------------------------------------------------------------

revoke all on public.event_details, public.dishes, public.rsvps, public.hosts,
              public.recovery_codes, public.host_pin_attempts
  from anon, authenticated;

grant select on public.event_details, public.dishes, public.rsvps to anon, authenticated;
grant insert, update, delete on public.dishes, public.rsvps to authenticated;
grant update on public.event_details to authenticated;
grant select, delete on public.hosts to authenticated;

-- ---------------------------------------------------------------------
-- RPC: verify_host_pin(pin)
-- Compares against the 'host_pin' secret in Supabase Vault. On success
-- the caller's (anonymous) user id is added to public.hosts.
-- Rate limited: 5 failures per user and 30 failures overall per 15 min.
-- ---------------------------------------------------------------------

create or replace function public.verify_host_pin(pin text)
returns boolean
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  uid        uuid := auth.uid();
  stored_pin text;
begin
  if uid is null then
    raise exception 'Not signed in' using errcode = '28000';
  end if;

  if (select count(*) from public.host_pin_attempts a
        where a.user_id = uid and a.attempted_at > now() - interval '15 minutes') >= 5
     or (select count(*) from public.host_pin_attempts a
        where a.attempted_at > now() - interval '15 minutes') >= 30 then
    raise exception 'Too many attempts. Try again in 15 minutes.' using errcode = 'P0001';
  end if;

  select ds.decrypted_secret into stored_pin
    from vault.decrypted_secrets ds
   where ds.name = 'host_pin'
   limit 1;

  if stored_pin is null or stored_pin = '' then
    raise exception 'Host PIN has not been set up yet.' using errcode = 'P0001';
  end if;

  if pin is null or btrim(pin) <> btrim(stored_pin) then
    insert into public.host_pin_attempts (user_id) values (uid);
    return false;
  end if;

  insert into public.hosts (user_id) values (uid) on conflict do nothing;
  return true;
end;
$$;

-- ---------------------------------------------------------------------
-- RPC: create_recovery_code()
-- Returns a fresh random code for the caller and stores only its hash.
-- ---------------------------------------------------------------------

create or replace function public.create_recovery_code()
returns text
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  uid  uuid := auth.uid();
  code text;
begin
  if uid is null then
    raise exception 'Not signed in' using errcode = '28000';
  end if;

  -- 2 x gen_random_uuid() = 244 random bits from the server's CSPRNG.
  code := replace(gen_random_uuid()::text, '-', '')
       || replace(gen_random_uuid()::text, '-', '');

  insert into public.recovery_codes (code_hash, user_id)
  values (encode(sha256(convert_to(code, 'UTF8')), 'hex'), uid);

  return code;
end;
$$;

-- ---------------------------------------------------------------------
-- RPC: redeem_recovery_code(code)
-- Moves every dish, the RSVP, the host flag and the recovery codes from
-- the identity that created the code to the caller's auth.uid().
-- Returns { ok, name } where name is the guest's last-used name.
-- ---------------------------------------------------------------------

create or replace function public.redeem_recovery_code(code text)
returns jsonb
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  new_uid  uuid := auth.uid();
  old_uid  uuid;
  hashed   text;
  guest    text;
begin
  if new_uid is null then
    raise exception 'Not signed in' using errcode = '28000';
  end if;

  hashed := encode(sha256(convert_to(coalesce(btrim(code), ''), 'UTF8')), 'hex');

  select rc.user_id into old_uid
    from public.recovery_codes rc
   where rc.code_hash = hashed
   for update;

  if old_uid is null then
    raise exception 'That edit link is not valid.' using errcode = 'P0001';
  end if;

  if old_uid <> new_uid then
    -- One RSVP per identity: the recovered RSVP wins over one made on
    -- this device in the meantime.
    if exists (select 1 from public.rsvps r where r.user_id = old_uid) then
      delete from public.rsvps r where r.user_id = new_uid;
    end if;

    update public.dishes         set user_id = new_uid where user_id = old_uid;
    update public.rsvps          set user_id = new_uid where user_id = old_uid;
    update public.recovery_codes set user_id = new_uid where user_id = old_uid;

    if exists (select 1 from public.hosts h where h.user_id = old_uid) then
      insert into public.hosts (user_id) values (new_uid) on conflict do nothing;
      delete from public.hosts h where h.user_id = old_uid;
    end if;
  end if;

  update public.recovery_codes set last_used_at = now() where code_hash = hashed;

  select coalesce(
           (select r.name from public.rsvps r where r.user_id = new_uid),
           (select d.guest_name from public.dishes d where d.user_id = new_uid
             order by d.created_at desc limit 1))
    into guest;

  return jsonb_build_object('ok', true, 'name', guest);
end;
$$;

revoke all on function public.verify_host_pin(text)      from public, anon;
revoke all on function public.create_recovery_code()      from public, anon;
revoke all on function public.redeem_recovery_code(text)  from public, anon;
grant execute on function public.verify_host_pin(text)     to authenticated;
grant execute on function public.create_recovery_code()     to authenticated;
grant execute on function public.redeem_recovery_code(text) to authenticated;
revoke all on function public.is_host()                    from public, anon;
grant execute on function public.is_host()                  to authenticated;

-- ---------------------------------------------------------------------
-- Realtime: broadcast row changes on these tables
-- ---------------------------------------------------------------------

do $$
declare
  t text;
begin
  if not exists (select 1 from pg_publication where pubname = 'supabase_realtime') then
    create publication supabase_realtime;
  end if;
  foreach t in array array['event_details', 'dishes', 'rsvps'] loop
    if not exists (
      select 1 from pg_publication_tables
       where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = t
    ) then
      execute format('alter publication supabase_realtime add table public.%I', t);
    end if;
  end loop;
end;
$$;

-- ---------------------------------------------------------------------
-- Dish suggestions ("Need an idea?")
-- ---------------------------------------------------------------------

create table if not exists public.dish_suggestions (
  id            uuid primary key default gen_random_uuid(),
  user_id       uuid not null default auth.uid(),
  suggested_by  text not null check (char_length(btrim(suggested_by)) between 1 and 40),
  dish_name     text not null check (char_length(btrim(dish_name)) between 1 and 60),
  category      text not null
                  check (category in ('starters','mains','sides','desserts','drinks')),
  tags          text[] not null default '{}'
                  check (tags <@ array['vegetarian','vegan','gluten_free','dairy_free',
                                       'contains_nuts','contains_alcohol']::text[]),
  note          text not null default '' check (char_length(note) <= 140),
  created_at    timestamptz not null default now()
);
create index if not exists dish_suggestions_created_at_idx on public.dish_suggestions (created_at);

-- A dish claimed from a suggestion points back at it; the suggestion then
-- shows as taken. Deleting the dish frees the suggestion again.
alter table public.dishes
  add column if not exists suggestion_id uuid references public.dish_suggestions(id) on delete set null;
create index if not exists dishes_suggestion_id_idx on public.dishes (suggestion_id);

alter table public.dish_suggestions enable row level security;
drop policy if exists "suggestions readable by all"    on public.dish_suggestions;
drop policy if exists "suggestions insert own"         on public.dish_suggestions;
drop policy if exists "suggestions update own or host" on public.dish_suggestions;
drop policy if exists "suggestions delete own or host" on public.dish_suggestions;
create policy "suggestions readable by all" on public.dish_suggestions
  for select to anon, authenticated using (true);
create policy "suggestions insert own" on public.dish_suggestions
  for insert to authenticated with check (user_id = auth.uid());
create policy "suggestions update own or host" on public.dish_suggestions
  for update to authenticated
  using (user_id = auth.uid() or public.is_host())
  with check (user_id = auth.uid() or public.is_host());
create policy "suggestions delete own or host" on public.dish_suggestions
  for delete to authenticated
  using (user_id = auth.uid() or public.is_host());

revoke all on public.dish_suggestions from anon, authenticated;
grant select on public.dish_suggestions to anon, authenticated;
grant insert, update, delete on public.dish_suggestions to authenticated;

do $$
begin
  if not exists (
    select 1 from pg_publication_tables
     where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'dish_suggestions'
  ) then
    alter publication supabase_realtime add table public.dish_suggestions;
  end if;
end;
$$;

-- ---------------------------------------------------------------------
-- Seed the single event row
-- ---------------------------------------------------------------------

insert into public.event_details (id) values (1) on conflict (id) do nothing;
