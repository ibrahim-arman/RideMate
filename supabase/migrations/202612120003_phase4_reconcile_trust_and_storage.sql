-- Phase 4 Reconciliation: align Trust, Messaging, Verification, Reports & Private Storage with profiles and ride_matches.
-- Idempotent migration designed to run after 202612100001, 202612120001, and 202612120002.

-- Allow trust admins to review profiles as well.
drop policy if exists "trust admins can read profiles" on public.profiles;
create policy "trust admins can read profiles"
  on public.profiles for select to authenticated
  using (public.is_trust_admin());

drop policy if exists "trust admins can review profile verification" on public.profiles;
create policy "trust admins can review profile verification"
  on public.profiles for update to authenticated
  using (public.is_trust_admin())
  with check (public.is_trust_admin());

-- Ensure any existing auth users referenced in Phase 4 tables have profiles rows.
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

-- Reconcile Phase 4 foreign keys to reference public.profiles(id).
alter table public.conversation_messages
  drop constraint if exists conversation_messages_sender_id_fkey,
  add constraint conversation_messages_sender_id_fkey
    foreign key (sender_id) references public.profiles(id) on delete cascade;

alter table public.student_verification_requests
  drop constraint if exists student_verification_requests_student_id_fkey,
  add constraint student_verification_requests_student_id_fkey
    foreign key (student_id) references public.profiles(id) on delete cascade;

alter table public.safety_reports
  drop constraint if exists safety_reports_reporter_id_fkey,
  add constraint safety_reports_reporter_id_fkey
    foreign key (reporter_id) references public.profiles(id) on delete cascade,
  drop constraint if exists safety_reports_reported_student_id_fkey,
  add constraint safety_reports_reported_student_id_fkey
    foreign key (reported_student_id) references public.profiles(id) on delete cascade;

alter table public.private_student_contacts
  drop constraint if exists private_student_contacts_student_id_fkey,
  add constraint private_student_contacts_student_id_fkey
    foreign key (student_id) references public.profiles(id) on delete cascade;

-- Link safety_reports optionally to ride_offers and ride_matches as well as conversations.
alter table public.safety_reports
  add column if not exists offer_id uuid references public.ride_offers(id) on delete set null,
  add column if not exists match_id uuid references public.ride_matches(id) on delete set null;

create index if not exists safety_reports_reporter_idx
  on public.safety_reports(reporter_id, created_at desc);

create index if not exists verification_requests_student_created_idx
  on public.student_verification_requests(student_id, created_at desc);

-- Keep profiles.verification_status synced with student_verification_requests.
create or replace function public.sync_verification_request_to_profile()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  update public.profiles
  set verification_status = new.status
  where id = new.student_id;
  return new;
end
$$;

drop trigger if exists verification_request_sync_profile on public.student_verification_requests;
create trigger verification_request_sync_profile
  after insert or update of status on public.student_verification_requests
  for each row execute function public.sync_verification_request_to_profile();

-- Ensure accepted matches have conversation rows (backfill safety).
insert into public.conversations (match_id)
select m.id
from public.ride_matches m
where m.status in ('accepted', 'completed')
on conflict (match_id) do nothing;

-- Reconcile conversation messaging RLS: only allow sending on currently accepted matches.
create or replace function public.is_active_conversation_member(target_conversation uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.conversations c
    join public.ride_matches r on r.id = c.match_id
    where c.id = target_conversation
      and r.status = 'accepted'
      and (r.rider_id = (select auth.uid()) or r.driver_id = (select auth.uid()))
  )
$$;

grant execute on function public.is_active_conversation_member(uuid) to authenticated;

drop policy if exists "matched students can send messages as themselves" on public.conversation_messages;
create policy "matched students can send messages as themselves"
  on public.conversation_messages for insert to authenticated
  with check (
    sender_id = (select auth.uid())
    and public.is_active_conversation_member(conversation_id)
  );

-- Private Supabase Storage bucket for student verification documents.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'verification-documents',
  'verification-documents',
  false,
  5242880,
  array['image/jpeg', 'image/png', 'image/webp', 'application/pdf']
)
on conflict (id) do update
  set public = false,
      file_size_limit = 5242880,
      allowed_mime_types = array['image/jpeg', 'image/png', 'image/webp', 'application/pdf'];

drop policy if exists "users and admins read own verification docs" on storage.objects;
create policy "users and admins read own verification docs"
  on storage.objects for select to authenticated
  using (
    bucket_id = 'verification-documents'
    and (
      (storage.foldername(name))[1] = (select auth.uid())::text
      or public.is_trust_admin()
    )
  );

drop policy if exists "users upload own verification docs" on storage.objects;
create policy "users upload own verification docs"
  on storage.objects for insert to authenticated
  with check (
    bucket_id = 'verification-documents'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

drop policy if exists "users update own verification docs" on storage.objects;
create policy "users update own verification docs"
  on storage.objects for update to authenticated
  using (
    bucket_id = 'verification-documents'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  )
  with check (
    bucket_id = 'verification-documents'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

drop policy if exists "users and admins delete own verification docs" on storage.objects;
create policy "users and admins delete own verification docs"
  on storage.objects for delete to authenticated
  using (
    bucket_id = 'verification-documents'
    and (
      (storage.foldername(name))[1] = (select auth.uid())::text
      or public.is_trust_admin()
    )
  );

do $$ begin
  alter publication supabase_realtime add table public.conversation_messages;
exception when duplicate_object then null;
end $$;
