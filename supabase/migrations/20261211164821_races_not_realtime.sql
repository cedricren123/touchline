-- Applied to the live project as migration 20261211164821 (races_not_realtime).
-- races must not be broadcast over Realtime: postgres_changes payloads include every column,
-- which would expose admin_key_hash. Open pages pick up race changes from the /api/tick response instead.
do $$
begin
  if exists (select 1 from pg_publication_tables where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'races') then
    alter publication supabase_realtime drop table public.races;
  end if;
end $$;
