-- Applied to the live project as migration 20261211151825 (multi_race).
-- Races
create table public.races (
  id uuid primary key default gen_random_uuid(),
  slug text unique not null,
  name text not null,
  start_at timestamptz not null,
  end_at timestamptz not null,
  admin_key_hash text,
  creator_ip_hash text,
  status text not null default 'scheduled',
  created_at timestamptz not null default now(),
  constraint races_length check (end_at > start_at)
);
create index races_window_idx on public.races (start_at, end_at);
create index races_creator_idx on public.races (creator_ip_hash, created_at desc);

alter table public.races enable row level security;
create policy "public read races" on public.races for select to anon, authenticated using (true);
-- Never expose secrets: column-level grants only.
revoke select on public.races from anon, authenticated;
grant select (id, slug, name, start_at, end_at, status, created_at) on public.races to anon, authenticated;

-- Migrate the London race
insert into public.races (slug, name, start_at, end_at, status)
values ('london', 'Supabase Builder Day London', '2026-12-10T20:10:53Z', '2026-12-10T20:10:53Z'::timestamptz + interval '90 minutes', 'finished');

-- Cars belong to a race
alter table public.cars add column race_id uuid references public.races(id) on delete cascade;
update public.cars set race_id = (select id from public.races where slug = 'london');
alter table public.cars alter column race_id set not null;
do $$ begin
  execute format('alter table public.cars alter column race_id set default %L::uuid', (select id from public.races where slug = 'london'));
end $$;
alter table public.cars drop constraint cars_repo_full_name_key;
alter table public.cars add constraint cars_race_repo_key unique (race_id, repo_full_name);
create index cars_race_idx on public.cars (race_id);

-- Fan boosts belong to a race
alter table public.fan_boosts add column race_id uuid references public.races(id) on delete cascade;
update public.fan_boosts f set race_id = c.race_id from public.cars c where c.id = f.car_id;
alter table public.fan_boosts alter column race_id set not null;
create index fan_boosts_race_idx on public.fan_boosts (race_id);

-- Events record the commit time; drop events without one in non-London races
-- (protects new races from the old single-race tick still running on main).
alter table public.race_events add column commit_at timestamptz;
create or replace function public.race_events_guard() returns trigger
language plpgsql set search_path = public as $$
begin
  if new.commit_at is null and (select r.slug from cars c join races r on r.id = c.race_id where c.id = new.car_id) <> 'london' then
    return null;
  end if;
  return new;
end $$;
create trigger race_events_guard before insert on public.race_events for each row execute function public.race_events_guard();

-- Fan boost: only while the car's race is live; records race_id.
create or replace function public.fan_boost(p_car uuid, p_device text) returns boolean
language plpgsql security invoker set search_path = public as $$
declare v_race uuid;
begin
  select c.race_id into v_race from cars c join races r on r.id = c.race_id
    where c.id = p_car and now() between r.start_at and r.end_at;
  if v_race is null then return false; end if;
  insert into fan_devices (device_id, last) values (p_device, now())
    on conflict (device_id) do update set last = now()
    where fan_devices.last <= now() - interval '1 second';
  if not found then return false; end if;
  insert into fan_boosts (car_id, device_id, race_id) values (p_car, p_device, v_race);
  update cars set fan_count = fan_count + 1 where id = p_car;
  return true;
end $$;
revoke execute on function public.fan_boost(uuid, text) from public, anon, authenticated;
grant execute on function public.fan_boost(uuid, text) to service_role;

alter publication supabase_realtime add table public.races;
