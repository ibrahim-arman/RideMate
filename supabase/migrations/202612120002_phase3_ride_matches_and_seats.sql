-- Phase 3: Reconcile ride_matches with ride_offers/profiles and enforce atomic seat updates.
-- Idempotent migration designed to run after 202612100001 and 202612120001.

create table if not exists public.ride_matches (
  id uuid primary key default gen_random_uuid(),
  offer_id uuid not null references public.ride_offers(id) on delete cascade,
  rider_id uuid not null references public.profiles(id) on delete cascade,
  driver_id uuid not null references public.profiles(id) on delete cascade,
  seats_requested integer not null default 1 check (seats_requested between 1 and 8),
  status text not null default 'pending'
    check (status in ('pending', 'accepted', 'declined', 'cancelled', 'completed')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (rider_id <> driver_id)
);

-- Reconcile legacy Phase 4 proposal columns (student_one / student_two) if they exist.
do $$
declare
  v_constraint record;
begin
  if exists (
    select 1 from information_schema.columns
    where table_schema = 'public' and table_name = 'ride_matches' and column_name = 'student_one'
  ) then
    for v_constraint in
      select c.conname
      from pg_constraint c
      join pg_class t on t.oid = c.conrelid
      join pg_namespace n on n.oid = t.relnamespace
      where n.nspname = 'public'
        and t.relname = 'ride_matches'
        and c.contype in ('c', 'u')
    loop
      execute format('alter table public.ride_matches drop constraint if exists %I', v_constraint.conname);
    end loop;

    drop policy if exists "matched students can read their match" on public.ride_matches;

    alter table public.ride_matches drop column if exists student_one;
    alter table public.ride_matches drop column if exists student_two;
  end if;
end
$$;

alter table public.ride_matches
  add column if not exists offer_id uuid references public.ride_offers(id) on delete cascade,
  add column if not exists rider_id uuid references public.profiles(id) on delete cascade,
  add column if not exists driver_id uuid references public.profiles(id) on delete cascade,
  add column if not exists seats_requested integer not null default 1,
  add column if not exists updated_at timestamptz not null default now();

alter table public.ride_matches alter column status set default 'pending';

-- Remove any orphaned placeholder rows lacking offer/rider/driver before adding NOT NULL constraints.
delete from public.ride_matches
where offer_id is null or rider_id is null or driver_id is null;

alter table public.ride_matches
  alter column offer_id set not null,
  alter column rider_id set not null,
  alter column driver_id set not null;

-- Ensure canonical check constraints on ride_matches.
do $$
declare
  v_constraint record;
begin
  for v_constraint in
    select c.conname
    from pg_constraint c
    join pg_class t on t.oid = c.conrelid
    join pg_namespace n on n.oid = t.relnamespace
    where n.nspname = 'public'
      and t.relname = 'ride_matches'
      and c.contype = 'c'
  loop
    execute format('alter table public.ride_matches drop constraint if exists %I', v_constraint.conname);
  end loop;
end
$$;

alter table public.ride_matches
  add constraint ride_matches_status_check
    check (status in ('pending', 'accepted', 'declined', 'cancelled', 'completed')),
  add constraint ride_matches_seats_requested_check
    check (seats_requested between 1 and 8),
  add constraint ride_matches_distinct_participants_check
    check (rider_id <> driver_id);

create unique index if not exists ride_matches_active_offer_rider_uidx
  on public.ride_matches(offer_id, rider_id)
  where status in ('pending', 'accepted');

create index if not exists ride_matches_rider_idx
  on public.ride_matches(rider_id, created_at desc);
create index if not exists ride_matches_driver_idx
  on public.ride_matches(driver_id, created_at desc);
create index if not exists ride_matches_offer_idx
  on public.ride_matches(offer_id, status);

drop trigger if exists ride_matches_set_updated_at on public.ride_matches;
create trigger ride_matches_set_updated_at
  before update on public.ride_matches
  for each row execute function public.set_updated_at();

-- Validate seat requests on insert against the target ride offer.
create or replace function public.handle_ride_match_before_insert()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_offer public.ride_offers%rowtype;
begin
  select * into v_offer
  from public.ride_offers
  where id = new.offer_id
  for update;

  if not found then
    raise exception 'Ride offer does not exist.';
  end if;

  if v_offer.status <> 'open' then
    raise exception 'This ride offer is no longer accepting seat requests.';
  end if;

  if new.rider_id = v_offer.driver_id then
    raise exception 'You cannot request a seat on your own ride offer.';
  end if;

  if new.seats_requested > v_offer.seats_available then
    raise exception 'Requested seats exceed seats currently available.';
  end if;

  new.driver_id := v_offer.driver_id;
  new.status := 'pending';
  return new;
end
$$;

drop trigger if exists ride_match_before_insert on public.ride_matches;
create trigger ride_match_before_insert
  before insert on public.ride_matches
  for each row execute function public.handle_ride_match_before_insert();

-- Enforce valid state transitions and atomic seat-count updates on accept/cancel.
create or replace function public.handle_ride_match_before_update()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_offer public.ride_offers%rowtype;
  v_uid uuid := (select auth.uid());
  v_is_admin boolean := false;
  v_is_service boolean := (current_setting('role', true) = 'service_role');
begin
  if new.offer_id is distinct from old.offer_id
     or new.rider_id is distinct from old.rider_id
     or new.driver_id is distinct from old.driver_id
     or new.seats_requested is distinct from old.seats_requested then
    raise exception 'Match participants, offer, and seat count cannot be modified.';
  end if;

  if new.status = old.status then
    return new;
  end if;

  if to_regclass('public.trust_admins') is not null and v_uid is not null then
    execute 'select exists (select 1 from public.trust_admins where user_id = $1)'
      into v_is_admin
      using v_uid;
  end if;

  if old.status = 'pending' and new.status = 'accepted' then
    if not (v_is_service or v_is_admin or v_uid = old.driver_id) then
      raise exception 'Only the driver can accept a seat request.';
    end if;

    select * into v_offer
    from public.ride_offers
    where id = old.offer_id
    for update;

    if not found or v_offer.status <> 'open' then
      raise exception 'Ride offer is no longer open.';
    end if;

    if v_offer.seats_available < old.seats_requested then
      raise exception 'Not enough seats remaining on this ride offer.';
    end if;

    update public.ride_offers
    set
      seats_available = v_offer.seats_available - old.seats_requested,
      status = case
        when v_offer.seats_available - old.seats_requested = 0 then 'full'
        else 'open'
      end
    where id = old.offer_id;

  elsif old.status = 'pending' and new.status = 'declined' then
    if not (v_is_service or v_is_admin or v_uid = old.driver_id) then
      raise exception 'Only the driver can decline a seat request.';
    end if;

  elsif old.status = 'pending' and new.status = 'cancelled' then
    if not (v_is_service or v_is_admin or v_uid = old.rider_id or (pg_trigger_depth() > 1 and v_uid = old.driver_id)) then
      raise exception 'Only the rider can cancel a pending seat request.';
    end if;

  elsif old.status = 'accepted' and new.status = 'cancelled' then
    if not (v_is_service or v_is_admin or v_uid = old.rider_id or v_uid = old.driver_id) then
      raise exception 'Only the rider or driver can cancel an accepted match.';
    end if;

    select * into v_offer
    from public.ride_offers
    where id = old.offer_id
    for update;

    if found then
      update public.ride_offers
      set
        seats_available = least(v_offer.seats_total, v_offer.seats_available + old.seats_requested),
        status = case
          when v_offer.status = 'full' then 'open'
          else v_offer.status
        end
      where id = old.offer_id;
    end if;

  elsif old.status = 'accepted' and new.status = 'completed' then
    if not (v_is_service or v_is_admin or v_uid = old.driver_id) then
      raise exception 'Only the driver can mark a match completed.';
    end if;

  else
    raise exception 'Invalid ride match status transition from % to %.', old.status, new.status;
  end if;

  return new;
end
$$;

drop trigger if exists ride_match_before_update on public.ride_matches;
create trigger ride_match_before_update
  before update on public.ride_matches
  for each row execute function public.handle_ride_match_before_update();

-- Cascade offer cancellation to active pending/accepted seat requests.
create or replace function public.handle_ride_offer_cancel()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if old.status is distinct from 'cancelled' and new.status = 'cancelled' then
    update public.ride_matches
    set status = 'cancelled'
    where offer_id = new.id
      and status in ('pending', 'accepted');
  end if;
  return new;
end
$$;

drop trigger if exists ride_offer_cancel_matches on public.ride_offers;
create trigger ride_offer_cancel_matches
  after update of status on public.ride_offers
  for each row execute function public.handle_ride_offer_cancel();

-- Update Phase 4 conversation trigger and membership check to match accepted rides.
create or replace function public.create_conversation_for_match()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.status = 'accepted' then
    insert into public.conversations(match_id)
    values (new.id)
    on conflict (match_id) do nothing;
  end if;
  return new;
end
$$;

drop trigger if exists ride_match_create_conversation on public.ride_matches;
create trigger ride_match_create_conversation
  after insert or update of status on public.ride_matches
  for each row execute function public.create_conversation_for_match();

create or replace function public.is_match_member(target_match uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.ride_matches r
    where r.id = target_match
      and r.status in ('accepted', 'completed')
      and (r.rider_id = (select auth.uid()) or r.driver_id = (select auth.uid()))
  )
$$;

grant execute on function public.is_match_member(uuid) to authenticated;

-- Allow riders to still read offers they have a match record on (even once full/cancelled/completed).
drop policy if exists "matched riders can read their ride offers" on public.ride_offers;
create policy "matched riders can read their ride offers"
  on public.ride_offers for select to authenticated
  using (
    exists (
      select 1
      from public.ride_matches m
      where m.offer_id = ride_offers.id
        and m.rider_id = (select auth.uid())
    )
  );

alter table public.ride_matches enable row level security;

drop policy if exists "matched students can read their match" on public.ride_matches;
drop policy if exists "match participants and admins can read matches" on public.ride_matches;
create policy "match participants and admins can read matches"
  on public.ride_matches for select to authenticated
  using (
    rider_id = (select auth.uid())
    or driver_id = (select auth.uid())
    or public.is_trust_admin()
  );

drop policy if exists "riders can request seats" on public.ride_matches;
create policy "riders can request seats"
  on public.ride_matches for insert to authenticated
  with check (
    rider_id = (select auth.uid())
    and status = 'pending'
  );

drop policy if exists "match participants can update match status" on public.ride_matches;
create policy "match participants can update match status"
  on public.ride_matches for update to authenticated
  using (
    rider_id = (select auth.uid())
    or driver_id = (select auth.uid())
    or public.is_trust_admin()
  )
  with check (
    rider_id = (select auth.uid())
    or driver_id = (select auth.uid())
    or public.is_trust_admin()
  );
