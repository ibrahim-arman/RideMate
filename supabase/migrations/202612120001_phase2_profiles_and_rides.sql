-- Phase 2: Student profiles, auto-profile signup trigger, ride_offers, and ride_requests.
-- Idempotent migration designed to run after 202612100001_phase4_trust_communication.sql.

create extension if not exists pgcrypto;

create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end
$$;

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null default '',
  university_email text,
  department text not null default '',
  role text not null default 'both' check (role in ('rider', 'driver', 'both')),
  bio text not null default '' check (length(bio) <= 500),
  verification_status text not null default 'unverified'
    check (verification_status in ('unverified', 'pending', 'verified', 'rejected')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

drop trigger if exists profiles_set_updated_at on public.profiles;
create trigger profiles_set_updated_at
  before update on public.profiles
  for each row execute function public.set_updated_at();

-- Prevent students from self-promoting verification_status directly via client profile edits.
create or replace function public.guard_profile_verification_status()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_is_admin boolean := false;
begin
  if new.verification_status is distinct from old.verification_status then
    if pg_trigger_depth() > 1 or current_setting('role', true) = 'service_role' then
      return new;
    end if;

    if to_regclass('public.trust_admins') is not null then
      execute 'select exists (select 1 from public.trust_admins where user_id = $1)'
        into v_is_admin
        using (select auth.uid());
    end if;

    if not coalesce(v_is_admin, false) then
      new.verification_status := old.verification_status;
    end if;
  end if;

  return new;
end
$$;

drop trigger if exists profiles_guard_verification_status on public.profiles;
create trigger profiles_guard_verification_status
  before update on public.profiles
  for each row execute function public.guard_profile_verification_status();

-- Auto-create profile when a new auth user signs up.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, full_name, university_email)
  values (
    new.id,
    coalesce(
      nullif(trim(new.raw_user_meta_data ->> 'full_name'), ''),
      nullif(split_part(coalesce(new.email, ''), '@', 1), ''),
      'Student'
    ),
    new.email
  )
  on conflict (id) do update
    set university_email = coalesce(public.profiles.university_email, excluded.university_email);

  return new;
end
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Backfill profiles for any existing auth users created before this migration.
insert into public.profiles (id, full_name, university_email)
select
  u.id,
  coalesce(
    nullif(trim(u.raw_user_meta_data ->> 'full_name'), ''),
    nullif(split_part(coalesce(u.email, ''), '@', 1), ''),
    'Student'
  ),
  u.email
from auth.users u
on conflict (id) do nothing;

alter table public.profiles enable row level security;

drop policy if exists "users can read own profile" on public.profiles;
create policy "users can read own profile"
  on public.profiles for select to authenticated
  using (id = (select auth.uid()));

drop policy if exists "users can insert own profile" on public.profiles;
create policy "users can insert own profile"
  on public.profiles for insert to authenticated
  with check (id = (select auth.uid()) and verification_status = 'unverified');

drop policy if exists "users can update own profile" on public.profiles;
create policy "users can update own profile"
  on public.profiles for update to authenticated
  using (id = (select auth.uid()))
  with check (id = (select auth.uid()));

-- Safe display-only profile lookup (never exposes university_email).
create or replace function public.get_public_profiles(p_user_ids uuid[])
returns table (
  id uuid,
  full_name text,
  department text,
  role text,
  bio text,
  verification_status text
)
language sql
stable
security definer
set search_path = ''
as $$
  select
    p.id,
    coalesce(nullif(trim(p.full_name), ''), 'Student') as full_name,
    p.department,
    p.role,
    p.bio,
    p.verification_status
  from public.profiles p
  where p.id = any(coalesce(p_user_ids, '{}'::uuid[]));
$$;

grant execute on function public.get_public_profiles(uuid[]) to anon, authenticated;

-- Ride offers posted by student drivers.
create table if not exists public.ride_offers (
  id uuid primary key default gen_random_uuid(),
  driver_id uuid not null references public.profiles(id) on delete cascade,
  origin text not null check (length(trim(origin)) between 2 and 120),
  destination text not null check (length(trim(destination)) between 2 and 120),
  departure_time timestamptz not null,
  seats_total integer not null check (seats_total between 1 and 8),
  seats_available integer not null check (seats_available >= 0 and seats_available <= seats_total),
  status text not null default 'open' check (status in ('open', 'full', 'cancelled', 'completed')),
  notes text check (notes is null or length(notes) <= 1000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists ride_offers_status_departure_idx
  on public.ride_offers(status, departure_time);
create index if not exists ride_offers_driver_created_idx
  on public.ride_offers(driver_id, created_at desc);

drop trigger if exists ride_offers_set_updated_at on public.ride_offers;
create trigger ride_offers_set_updated_at
  before update on public.ride_offers
  for each row execute function public.set_updated_at();

alter table public.ride_offers enable row level security;

drop policy if exists "public can read active ride offers" on public.ride_offers;
create policy "public can read active ride offers"
  on public.ride_offers for select to anon, authenticated
  using (status = 'open');

drop policy if exists "drivers can read own ride offers" on public.ride_offers;
create policy "drivers can read own ride offers"
  on public.ride_offers for select to authenticated
  using (driver_id = (select auth.uid()));

drop policy if exists "drivers can create own ride offers" on public.ride_offers;
create policy "drivers can create own ride offers"
  on public.ride_offers for insert to authenticated
  with check (
    driver_id = (select auth.uid())
    and seats_available = seats_total
    and status = 'open'
  );

drop policy if exists "drivers can update own ride offers" on public.ride_offers;
create policy "drivers can update own ride offers"
  on public.ride_offers for update to authenticated
  using (driver_id = (select auth.uid()))
  with check (driver_id = (select auth.uid()));

drop policy if exists "drivers can delete own ride offers" on public.ride_offers;
create policy "drivers can delete own ride offers"
  on public.ride_offers for delete to authenticated
  using (driver_id = (select auth.uid()));

-- Ride requests posted by student riders.
create table if not exists public.ride_requests (
  id uuid primary key default gen_random_uuid(),
  rider_id uuid not null references public.profiles(id) on delete cascade,
  origin text not null check (length(trim(origin)) between 2 and 120),
  destination text not null check (length(trim(destination)) between 2 and 120),
  departure_time timestamptz not null,
  seats_needed integer not null default 1 check (seats_needed between 1 and 6),
  status text not null default 'open' check (status in ('open', 'matched', 'cancelled', 'completed')),
  notes text check (notes is null or length(notes) <= 1000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists ride_requests_status_departure_idx
  on public.ride_requests(status, departure_time);
create index if not exists ride_requests_rider_created_idx
  on public.ride_requests(rider_id, created_at desc);

drop trigger if exists ride_requests_set_updated_at on public.ride_requests;
create trigger ride_requests_set_updated_at
  before update on public.ride_requests
  for each row execute function public.set_updated_at();

alter table public.ride_requests enable row level security;

drop policy if exists "public can read active ride requests" on public.ride_requests;
create policy "public can read active ride requests"
  on public.ride_requests for select to anon, authenticated
  using (status = 'open');

drop policy if exists "riders can read own ride requests" on public.ride_requests;
create policy "riders can read own ride requests"
  on public.ride_requests for select to authenticated
  using (rider_id = (select auth.uid()));

drop policy if exists "riders can create own ride requests" on public.ride_requests;
create policy "riders can create own ride requests"
  on public.ride_requests for insert to authenticated
  with check (rider_id = (select auth.uid()) and status = 'open');

drop policy if exists "riders can update own ride requests" on public.ride_requests;
create policy "riders can update own ride requests"
  on public.ride_requests for update to authenticated
  using (rider_id = (select auth.uid()))
  with check (rider_id = (select auth.uid()));

drop policy if exists "riders can delete own ride requests" on public.ride_requests;
create policy "riders can delete own ride requests"
  on public.ride_requests for delete to authenticated
  using (rider_id = (select auth.uid()));
