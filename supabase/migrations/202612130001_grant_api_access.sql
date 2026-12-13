-- Grant API access so RLS policies can take effect.
-- Run after the other migrations.
grant usage on schema public to anon, authenticated;

-- Public visitors can only read the two listing tables (RLS limits this to open rows)
grant select on public.ride_offers, public.ride_requests to anon;

-- Signed-in users; RLS still decides which rows they can touch
grant select, insert, update, delete on all tables in schema public to authenticated;
grant usage, select on all sequences in schema public to authenticated;
grant execute on all functions in schema public to authenticated;
