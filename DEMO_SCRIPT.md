# Demonstration guide

## Honest status

The current trust screen is a setup gate because auth and backend integration are missing. There are no sample conversations or admin controls. This checkout is not ready for a live product demonstration.

## Prototype walkthrough

1. Open the trust screen and explain that it blocks unavailable features instead of fabricating a connected inbox.
2. Explain the prerequisites shown: student sign-in, canonical ride-match records, reviewed row-level security, private document storage, and cross-account tests.
3. Refer to `ARCHITECTURE.md` for the proposed data model and `TEST_REPORT.md` for the current gate status.
4. Do not claim messaging, verification, reporting, or moderation is operational.

## Live-demo readiness checklist

- Connect actual auth and canonical rides/matches to Supabase.
- Apply reviewed migrations, private Storage policies, and admin provisioning.
- Verify non-members cannot read or send messages; verify reporter/admin visibility and private contact isolation.
- Test realtime across two authenticated browsers and refresh persistence.
- Run build, automated tests, responsive and keyboard checks; record results in `TEST_REPORT.md`.
- Use dedicated test accounts and synthetic data. Never expose private keys or real student contact details on screen.
