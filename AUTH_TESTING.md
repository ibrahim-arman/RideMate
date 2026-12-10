# Supabase authentication manual test guide

Authentication is implemented with Supabase Auth email/password methods. It has not been tested against a live Supabase project in this workspace because project credentials were not supplied. Use a dedicated development project and test email addresses.

## Configure the project

1. In Supabase, enable the Email provider under Authentication → Sign In / Providers.
2. Under Authentication URL Configuration, set the local site URL to `http://localhost:5173` and allow the callback/redirect URL `http://localhost:5173/app`.
3. Choose the email confirmation policy for the test. If enabled, use an inbox you control; if disabled, signup may immediately return a session.
4. Copy `.env.example` to `.env.local`, then set `VITE_SUPABASE_URL` and the project's public anon/publishable key. Never use a service-role key in this file.
5. Restart Vite after changing env values.

## Checklist

- [ ] With no `.env.local`, `/signup` explains that Supabase is not configured and disables submission.
- [ ] With Supabase configured, a valid name, email, and matching password of at least 8 characters can be submitted.
- [ ] An invalid email, empty field, too-short password, and mismatched confirmation are rejected with accessible feedback.
- [ ] If confirmation is enabled, signup reports that the user should check email and the confirmation link returns to `/app`.
- [ ] If confirmation is disabled, successful signup enters the protected account page.
- [ ] Logging in with the new account opens `/app`; refresh preserves the Supabase session.
- [ ] Visiting `/app` while signed out redirects to `/login`; after login the user returns to the originally requested path.
- [ ] A wrong password shows an error without exposing keys or losing the form.
- [ ] Sign out returns to the landing page and `/app` again requires login.
- [ ] Test at narrow mobile and desktop widths; keyboard users can reach the form, navigation, and skip link.

## Why this matters

Auth state in a browser must come from the Supabase session, not a manually toggled UI flag. The protected route is a navigation convenience; sensitive data still needs database RLS in Phase 2. Do not treat client-side checks as authorization.

## Known limitation

There is no university-domain enforcement yet. Do not add a client-side domain allowlist and call it secure; Phase 2 must enforce allowed domains server-side (for example, through a trusted database trigger/function) and test bypass attempts.
