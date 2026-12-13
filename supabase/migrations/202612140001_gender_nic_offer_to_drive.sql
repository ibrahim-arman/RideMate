-- Gender-restricted rides, NIC verification, and drivers offering on ride requests.
-- Idempotent: safe to re-run.

-- 1. Profile columns -------------------------------------------------------
alter table public.profiles
  add column if not exists gender text check (gender in ('male','female')),
  add column if not exists nic_number text
    check (nic_number is null or nic_number ~ '^[0-9]{5}-?[0-9]{7}-?[0-9]$'),
  add column if not exists nic_verified boolean not null default false;

-- Only a trust admin (or the SQL editor) can set nic_verified.
-- Changing the NIC number resets verification.
create or replace function public.protect_nic_verification()
returns trigger language plpgsql set search_path = '' as $$
begin
  if current_user in ('anon','authenticated') and not public.is_trust_admin() then
    if tg_op = 'INSERT' then
      new.nic_verified := false;
    else
      new.nic_verified := old.nic_verified;
      if new.nic_number is distinct from old.nic_number then
        new.nic_verified := false;
      end if;
    end if;
  end if;
  return new;
end;
$$;

drop trigger if exists profiles_protect_nic_verification on public.profiles;
create trigger profiles_protect_nic_verification
  before insert or update on public.profiles
  for each row execute function public.protect_nic_verification();

-- 2. Public profile function now also returns the verified yes/no only ------
drop function if exists public.get_public_profiles(uuid[]);
create function public.get_public_profiles(p_user_ids uuid[])
returns table(id uuid, full_name text, department text, role text, bio text,
              verification_status text, nic_verified boolean)
language sql stable security definer set search_path = '' as $$
  select p.id,
         coalesce(nullif(trim(p.full_name), ''), 'Student'),
         p.department, p.role, p.bio, p.verification_status, p.nic_verified
  from public.profiles p
  where p.id = any(coalesce(p_user_ids, '{}'::uuid[]));
$$;
grant execute on function public.get_public_profiles(uuid[]) to anon, authenticated;

-- 3. Gender-restricted listings ---------------------------------------------
alter table public.ride_offers
  add column if not exists gender_restriction text not null default 'any'
    check (gender_restriction in ('any','male','female'));
alter table public.ride_requests
  add column if not exists gender_restriction text not null default 'any'
    check (gender_restriction in ('any','male','female'));

create or replace function public.gender_allowed(p_restriction text)
returns boolean language sql stable security definer set search_path = '' as $$
  select coalesce(p_restriction, 'any') = 'any'
    or exists (select 1 from public.profiles p
               where p.id = (select auth.uid()) and p.gender = p_restriction);
$$;

create or replace function public.offer_allows_current_user(p_offer uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.ride_offers o
                 where o.id = p_offer and public.gender_allowed(o.gender_restriction));
$$;

create or replace function public.request_allows_current_user(p_request uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.ride_requests r
                 where r.id = p_request and r.status = 'open'
                   and public.gender_allowed(r.gender_restriction));
$$;

create or replace function public.request_owner(p_request uuid)
returns uuid language sql stable security definer set search_path = '' as $$
  select rider_id from public.ride_requests where id = p_request;
$$;

grant execute on function public.gender_allowed(text),
  public.offer_allows_current_user(uuid),
  public.request_allows_current_user(uuid),
  public.request_owner(uuid) to anon, authenticated;

-- Public boards: open listings, minus ones restricted to the other gender.
drop policy if exists "public can read active ride offers" on public.ride_offers;
create policy "public can read active ride offers" on public.ride_offers
  for select using (status = 'open' and public.gender_allowed(gender_restriction));

drop policy if exists "public can read active ride requests" on public.ride_requests;
create policy "public can read active ride requests" on public.ride_requests
  for select using (status = 'open' and public.gender_allowed(gender_restriction));

-- Seat requests: also blocked on restricted offers you are not eligible for.
drop policy if exists "riders can request seats" on public.ride_matches;
create policy "riders can request seats" on public.ride_matches
  for insert with check (
    rider_id = (select auth.uid())
    and status = 'pending'
    and public.offer_allows_current_user(offer_id)
  );

-- 4. Drivers offering a seat on a rider's request ---------------------------
create table if not exists public.ride_request_offers (
  id uuid primary key default gen_random_uuid(),
  request_id uuid not null references public.ride_requests(id) on delete cascade,
  driver_id uuid not null references public.profiles(id) on delete cascade,
  message text,
  status text not null default 'pending'
    check (status in ('pending','accepted','declined','cancelled')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (request_id, driver_id)
);
create index if not exists ride_request_offers_request_idx on public.ride_request_offers(request_id);
create index if not exists ride_request_offers_driver_idx on public.ride_request_offers(driver_id);

alter table public.ride_request_offers enable row level security;

drop policy if exists "offer participants can read" on public.ride_request_offers;
create policy "offer participants can read" on public.ride_request_offers
  for select to authenticated using (
    driver_id = (select auth.uid())
    or public.request_owner(request_id) = (select auth.uid())
    or public.is_trust_admin()
  );

drop policy if exists "drivers can offer on requests" on public.ride_request_offers;
create policy "drivers can offer on requests" on public.ride_request_offers
  for insert to authenticated with check (
    driver_id = (select auth.uid())
    and status = 'pending'
    and public.request_owner(request_id) <> (select auth.uid())
    and public.request_allows_current_user(request_id)
  );

drop policy if exists "offer participants can update" on public.ride_request_offers;
create policy "offer participants can update" on public.ride_request_offers
  for update to authenticated
  using (driver_id = (select auth.uid()) or public.request_owner(request_id) = (select auth.uid()))
  with check (driver_id = (select auth.uid()) or public.request_owner(request_id) = (select auth.uid()));

-- Only status may change: rider accepts/declines, driver cancels.
create or replace function public.guard_ride_request_offer()
returns trigger language plpgsql set search_path = '' as $$
begin
  if new.request_id <> old.request_id or new.driver_id <> old.driver_id
     or new.message is distinct from old.message then
    raise exception 'Only the status of an offer can be changed';
  end if;
  if new.status = old.status then
    return new;
  end if;
  if current_user not in ('anon','authenticated') then
    return new;
  end if;
  if (select auth.uid()) = public.request_owner(old.request_id)
     and old.status = 'pending' and new.status in ('accepted','declined') then
    return new;
  elsif (select auth.uid()) = old.driver_id
     and old.status in ('pending','accepted') and new.status = 'cancelled' then
    return new;
  end if;
  raise exception 'Invalid status change';
end;
$$;

drop trigger if exists ride_request_offers_guard on public.ride_request_offers;
create trigger ride_request_offers_guard
  before update on public.ride_request_offers
  for each row execute function public.guard_ride_request_offer();

drop trigger if exists ride_request_offers_set_updated_at on public.ride_request_offers;
create trigger ride_request_offers_set_updated_at
  before update on public.ride_request_offers
  for each row execute function public.set_updated_at();

grant select, insert, update on public.ride_request_offers to authenticated;