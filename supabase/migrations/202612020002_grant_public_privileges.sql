-- Grant the standard Supabase API privileges to the anon/authenticated/
-- service_role roles. Row Level Security (already enabled on every public
-- table) stays the source of truth for which rows each role can read, while
-- service_role bypasses RLS for the trusted server-side API. Non-destructive:
-- grants privileges only, no data is touched.

grant usage on schema public to anon, authenticated, service_role;
grant all on all tables in schema public to anon, authenticated, service_role;
grant all on all sequences in schema public to anon, authenticated, service_role;
grant all on all routines in schema public to anon, authenticated, service_role;

-- Keep any future tables/sequences/functions consistent with the above.
alter default privileges in schema public
  grant all on tables to anon, authenticated, service_role;
alter default privileges in schema public
  grant all on sequences to anon, authenticated, service_role;
alter default privileges in schema public
  grant all on routines to anon, authenticated, service_role;
