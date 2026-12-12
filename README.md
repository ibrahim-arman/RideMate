# RideMate

RideMate is a campus carpooling web application built with Vite, React 18, React Router, and Supabase (Auth, Postgres with Row-Level Security, Realtime, and private Storage).

## Routes

- `/` — Landing page and platform overview
- `/offers` — Public ride offers board (search/filter by origin, destination, date; signed-in drivers can post offers; signed-in riders can request seats)
- `/requests` — Public ride requests board (search/filter by origin, destination, date; signed-in riders can post requests)
- `/login` — Email/password login
- `/signup` — Student account registration
- `/app` — Protected student account home (editable profile, incoming/outgoing seat match requests with Accept / Decline / Cancel / Complete, and posted offers/requests)
- `/trust` — Protected Trust & Communication Center (private student ID verification upload/status, per-match messaging thread, and safety reporting linked to rides/users)

## Requirements

- Node.js 20 or later and npm
- A Supabase project to enable authentication, live ride listings, seat matching, messaging, verification storage, and safety reporting

## Local setup

```sh
npm ci
Copy-Item .env.example .env.local
# Set VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY in .env.local
npm run dev
```

Vite serves the app locally (typically at `http://localhost:5173`). `npm run build` outputs the production bundle to `dist/`; `npm run preview` serves the build locally. Restart Vite after changing `.env.local`.

Without `.env.local`, the app still loads safely and displays non-blocking setup notices with empty states instead of crashing.

> **Security note:** Only `VITE_SUPABASE_URL` and the public `VITE_SUPABASE_ANON_KEY` belong in `.env.local` or frontend hosting environment variables. **Never** place a Supabase `service_role` key in `.env.local`, `VITE_*` variables, or browser code. Never commit `.env.local`.

## Applying Database Migrations in Supabase SQL Editor

Apply all migrations in `supabase/migrations/` in exact chronological order using either the Supabase CLI (`supabase db push`) or the **Supabase Dashboard → SQL Editor**:

1. Open your Supabase project dashboard and go to **SQL Editor → New query**.
2. Paste and run **`supabase/migrations/202612100001_phase4_trust_communication.sql`** (creates base Phase 4 trust, messaging, verification, safety report, and `trust_admins` structures).
3. Paste and run **`supabase/migrations/202612120001_phase2_profiles_and_rides.sql`** (creates `profiles` with the auto-profile signup trigger, `get_public_profiles` safe display RPC, `ride_offers`, `ride_requests`, and RLS policies).
4. Paste and run **`supabase/migrations/202612120002_phase3_ride_matches_and_seats.sql`** (reconciles `ride_matches` to `offer_id` / `rider_id` / `driver_id` / `seats_requested` / `status`, enforces atomic seat-count updates via row-level locking triggers on accept/cancel, and updates match membership helpers).
5. Paste and run **`supabase/migrations/202612120003_phase4_reconcile_trust_and_storage.sql`** (links Phase 4 tables to `profiles`, `ride_offers`, and `ride_matches`, syncs verification status to `profiles`, creates the private `verification-documents` Storage bucket, and configures participant/owner-only Storage & Realtime RLS policies).

All migrations are idempotent and can be re-run safely if needed.

### Verification & Security Model

- **Public read scope:** Anonymous visitors can read only active (`status = 'open'`) `ride_offers` and `ride_requests`, plus non-sensitive display names/departments via `get_public_profiles`. Private `university_email` values, verification documents, messages, and safety reports are never exposed publicly.
- **Seat matching:** Seat counts (`ride_offers.seats_available`) and status transitions (`pending` → `accepted` / `declined` / `cancelled` / `completed`) are enforced inside Postgres triggers using `FOR UPDATE` row locks so concurrent requests cannot oversell seats.
- **Private Storage:** Student verification documents are uploaded to the private `verification-documents` bucket under `<auth.uid()>/<filename>` and accessed only via short-lived signed URLs by the owner or `trust_admins`.

## Deployment outline

For static hosting (Netlify, Vercel, Cloudflare Pages):
1. Build with `npm ci && npm run build` and publish `dist/`.
2. Configure SPA fallback to `index.html`.
3. Set `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` in the hosting provider's environment settings.
4. Ensure all four SQL migrations above have been applied to the target Supabase project and configure Supabase Auth redirect URLs (`/app`).

## Project documents

- `ARCHITECTURE.md` — architecture and ERD
- `LEARNING.md` — concepts, data flows, and viva prep
- `TEST_REPORT.md` — checks and gate status
- `AUTH_TESTING.md` — manual authentication setup and test steps
- `SEED_ADMIN.md` — trusted admin provisioning (`trust_admins`)
- `DEMO_SCRIPT.md` — live walkthrough checklist
