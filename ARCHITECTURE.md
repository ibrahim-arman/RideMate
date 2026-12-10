# Architecture and ERD

## Frontend foundation

The browser entry is `src/main.jsx` → `src/App.jsx`. `AuthProvider` owns the Supabase session; `SiteLayout` provides the responsive navbar/footer; routes expose the landing page, login/signup, `/styleguide`, and protected `/app` and `/trust` pages. The Supabase client reads only `VITE_SUPABASE_URL` and the public anon key from build-time environment variables. Missing configuration disables auth submission and displays setup guidance.

## Phase 1 data flow

```mermaid
flowchart LR
  Browser[React browser app] -->|anon key + email/password| Auth[Supabase Auth]
  Auth -->|session and user| Context[AuthContext]
  Context -->|session state| Routes[Public and protected routes]
```

The browser never receives a service-role key. Protected routes improve navigation but do not authorize database access. RLS must protect Phase 2 data.

## Proposed Phase 4 data model

```mermaid
erDiagram
  AUTH_USERS ||--o{ RIDE_MATCHES : student_one
  AUTH_USERS ||--o{ RIDE_MATCHES : student_two
  RIDE_MATCHES ||--|| CONVERSATIONS : creates
  CONVERSATIONS ||--o{ CONVERSATION_MESSAGES : contains
  AUTH_USERS ||--o{ CONVERSATION_MESSAGES : sends
  AUTH_USERS ||--o{ STUDENT_VERIFICATION_REQUESTS : requests
  AUTH_USERS ||--o{ SAFETY_REPORTS : reports
  AUTH_USERS ||--o{ SAFETY_REPORTS : reported
  AUTH_USERS ||--o| PRIVATE_STUDENT_CONTACTS : owns
  AUTH_USERS ||--o| TRUST_ADMINS : assigned
```

This is a proposal from the Phase 4 migration, not a complete application ERD. The migration defines its own `ride_matches` table, while no canonical Phase 2 ride/match schema exists in the checkout. Reconcile schemas before applying it.

## Why this matters

A protected React route can be bypassed by direct API calls. Authentication identifies the caller; database RLS must decide which records that caller may read or change.
