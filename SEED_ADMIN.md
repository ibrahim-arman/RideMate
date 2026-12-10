# Admin setup (trusted operators only)

The Phase 4 migration creates `public.trust_admins`. It has RLS enabled and deliberately defines no client read/write policy. The browser's anon key cannot grant admin access.

## Provision an admin

1. Apply the reviewed migration to the intended Supabase project.
2. In a trusted environment, identify the admin's existing Auth UUID from Supabase Dashboard → Authentication → Users. Verify their campus identity out of band.
3. Use the SQL editor while signed in as a project owner, or a protected migration, to run:

```sql
insert into public.trust_admins (user_id)
values ('REPLACE-WITH-VERIFIED-AUTH-USER-UUID')
on conflict (user_id) do nothing;
```

4. Confirm only the expected UUID is present and test admin/non-admin behavior with separate accounts.
5. To revoke:

```sql
delete from public.trust_admins
where user_id = 'REPLACE-WITH-VERIFIED-AUTH-USER-UUID';
```

Never put the service-role key in frontend code, a `VITE_` variable, source control, a demo recording, or a public issue. Keep it in the Supabase dashboard or a protected server/CI secret store. This repository currently has no connected admin screen; provisioning a row alone does not make the local admin preview secure or functional.
