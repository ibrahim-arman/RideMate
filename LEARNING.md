# Learning notes and viva preparation

## Phase 1 concepts

- **Vite and React:** Vite serves and bundles the React app; React components render the interface and own local view state.
- **React Router:** maps paths to page components. `RequireAuth` redirects signed-out visitors while preserving the requested path for post-login navigation.
- **Supabase Auth:** email/password methods authenticate against Supabase and return a session. `AuthContext` subscribes to auth events and hydrates the current session on page load.
- **Public anon key:** the browser key identifies the project but is not secret. It must never be paired with service-role credentials in frontend code.
- **Responsive design tokens:** shared CSS variables and breakpoints keep UI spacing, colors, typography, and mobile navigation consistent.

## Auth flow

Landing page → signup/login form → Supabase Auth → `AuthContext` session → protected `/app`. On signup with email confirmation enabled, the UI asks the user to confirm their email; the redirect is `/app`. `AUTH_TESTING.md` documents manual checks because no test project credentials were supplied.

## Why this matters

A React route guard is not a security boundary. It keeps the navigation understandable, while actual database authorization must be enforced by Supabase RLS in later phases. Likewise, checking a university email domain in browser JavaScript would be bypassable; Phase 2 must enforce it server-side.

## Later-phase concepts

- **Relational modeling:** a ride offer or request references its owner; responses reference listings; constraints and transactions protect seat counts.
- **Row-level security (RLS):** Postgres evaluates policies per request; database policies protect data regardless of the client.
- **Realtime:** Supabase can push committed changes to authenticated subscribers, while RLS still controls which rows are visible.
- **Private contact data:** personal phone/email belongs in owner-restricted data, not public ride results.
- **Admin allowlist:** admin membership must be provisioned by a trusted operator, never self-assigned by browser code.

## Viva questions

**Why use an AuthContext?** It centralizes session hydration and auth event handling so routes and navigation share one source of truth.

**Does RequireAuth protect database rows?** No. It controls the React route. RLS is required for data authorization.

**Why not enforce campus email domains in React?** Client code can be altered or bypassed. Enforce the domain on a trusted server/database boundary and test direct API requests.

**Why separate public and service-role keys?** The anon key is intended for clients under RLS. The service-role key bypasses RLS and belongs only in trusted server environments.

**What is incomplete?** Phase 2 marketplace tables and flows are not present; the trust schema is not yet integrated with a canonical match schema.
