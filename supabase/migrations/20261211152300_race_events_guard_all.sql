-- Applied to the live project as migration 20261211152300 (race_events_guard_all).
-- Only the race-scoped tick (which records commit_at) may add events. This freezes London
-- against the old single-race code still deployed on main.
create or replace function public.race_events_guard() returns trigger
language plpgsql set search_path = public as $$
begin
  if new.commit_at is null then return null; end if;
  return new;
end $$;
