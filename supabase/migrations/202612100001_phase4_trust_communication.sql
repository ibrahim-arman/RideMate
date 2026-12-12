-- Phase 4: matched-student messaging, private verification and safety reports.
-- Apply with Supabase CLI after enabling RLS on the project's auth schema.
create extension if not exists pgcrypto;

create table if not exists public.ride_matches (
  id uuid primary key default gen_random_uuid(),
  student_one uuid not null references auth.users(id) on delete cascade,
  student_two uuid not null references auth.users(id) on delete cascade,
  status text not null default 'matched' check (status in ('matched','completed','cancelled')),
  created_at timestamptz not null default now(),
  check (student_one <> student_two),
  unique (student_one, student_two)
);

create table if not exists public.conversations (
  id uuid primary key default gen_random_uuid(),
  match_id uuid not null unique references public.ride_matches(id) on delete cascade,
  created_at timestamptz not null default now()
);
-- A conversation is created as soon as the trusted matching flow creates a match.
create or replace function public.create_conversation_for_match()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if new.status = 'matched' then
    insert into public.conversations(match_id) values (new.id) on conflict (match_id) do nothing;
  end if;
  return new;
end
$$;
drop trigger if exists ride_match_create_conversation on public.ride_matches;
create trigger ride_match_create_conversation after insert or update of status on public.ride_matches
  for each row execute function public.create_conversation_for_match();
create table if not exists public.conversation_messages (
  id uuid primary key default gen_random_uuid(),
  conversation_id uuid not null references public.conversations(id) on delete cascade,
  sender_id uuid not null references auth.users(id) on delete cascade,
  body text not null check (length(trim(body)) between 1 and 4000),
  created_at timestamptz not null default now()
);
create index if not exists conversation_messages_conversation_created_idx
  on public.conversation_messages(conversation_id, created_at);

create table if not exists public.student_verification_requests (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references auth.users(id) on delete cascade,
  campus_email text not null,
  document_path text,
  status text not null default 'pending' check (status in ('pending','verified','rejected')),
  reviewed_by uuid references auth.users(id),
  reviewed_at timestamptz,
  created_at timestamptz not null default now()
);
create index if not exists verification_requests_pending_idx on public.student_verification_requests(created_at) where status='pending';

create table if not exists public.safety_reports (
  id uuid primary key default gen_random_uuid(),
  reporter_id uuid not null references auth.users(id) on delete cascade,
  reported_student_id uuid not null references auth.users(id) on delete cascade,
  conversation_id uuid references public.conversations(id) on delete set null,
  reason text not null check (length(trim(reason)) between 3 and 120),
  details text check (details is null or length(details) <= 4000),
  status text not null default 'open' check (status in ('open','reviewing','resolved','dismissed')),
  created_at timestamptz not null default now()
);

-- Admins are managed only by trusted service-role operations; never by client profile edits.
create table if not exists public.trust_admins (
  user_id uuid primary key references auth.users(id) on delete cascade,
  created_at timestamptz not null default now()
);
alter table public.trust_admins enable row level security;
create or replace function public.is_trust_admin()
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.trust_admins where user_id = (select auth.uid()))
$$;
create or replace function public.is_match_member(target_match uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.ride_matches r where r.id = target_match
    and r.status = 'matched' and (r.student_one = (select auth.uid()) or r.student_two = (select auth.uid())))
$$;
create or replace function public.is_conversation_member(target_conversation uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.conversations c where c.id = target_conversation and public.is_match_member(c.match_id))
$$;

alter table public.ride_matches enable row level security;
alter table public.conversations enable row level security;
alter table public.conversation_messages enable row level security;
alter table public.student_verification_requests enable row level security;
alter table public.safety_reports enable row level security;

create policy "matched students can read their match" on public.ride_matches for select to authenticated
  using (student_one = (select auth.uid()) or student_two = (select auth.uid()) or public.is_trust_admin());
create policy "matched students can read their conversation" on public.conversations for select to authenticated
  using (public.is_match_member(match_id) or public.is_trust_admin());
create policy "matched students can read messages" on public.conversation_messages for select to authenticated
  using (public.is_conversation_member(conversation_id) or public.is_trust_admin());
create policy "matched students can send messages as themselves" on public.conversation_messages for insert to authenticated
  with check (sender_id = (select auth.uid()) and public.is_conversation_member(conversation_id));
grant execute on function public.is_trust_admin() to authenticated;
grant execute on function public.is_match_member(uuid) to authenticated;
grant execute on function public.is_conversation_member(uuid) to authenticated;

create policy "students can view own verification request" on public.student_verification_requests for select to authenticated
  using (student_id = (select auth.uid()) or public.is_trust_admin());
create policy "students can request verification" on public.student_verification_requests for insert to authenticated
  with check (student_id = (select auth.uid()) and status = 'pending' and reviewed_by is null and reviewed_at is null);
create policy "admins can review verification" on public.student_verification_requests for update to authenticated
  using (public.is_trust_admin()) with check (public.is_trust_admin());

create policy "reporter and admins can read reports" on public.safety_reports for select to authenticated
  using (reporter_id = (select auth.uid()) or public.is_trust_admin());
create policy "students can submit reports about others" on public.safety_reports for insert to authenticated
  with check (reporter_id = (select auth.uid()) and reported_student_id <> (select auth.uid()) and status = 'open');
create policy "admins can manage reports" on public.safety_reports for update to authenticated
  using (public.is_trust_admin()) with check (public.is_trust_admin());

-- Private contact data must never be selected by other students or exposed to anon clients.
create table if not exists public.private_student_contacts (
  student_id uuid primary key references auth.users(id) on delete cascade,
  phone text,
  personal_email text,
  updated_at timestamptz not null default now()
);
alter table public.private_student_contacts enable row level security;
create policy "students can manage their own private contact" on public.private_student_contacts for all to authenticated
  using (student_id = (select auth.uid())) with check (student_id = (select auth.uid()));

-- Broadcast changes only through the authenticated table stream; RLS continues to gate reads.
do $$ begin
  alter publication supabase_realtime add table public.conversation_messages;
exception when duplicate_object then null;
end $$;
