-- Applied to the live project as migration 20261210192552 (pit_wall_schema).
create table public.cars (
  id uuid primary key default gen_random_uuid(),
  repo_full_name text unique not null,
  display_name text not null,
  avatar_url text,
  color text not null,
  points int not null default 0,
  commits int not null default 0,
  last_checked timestamptz,
  created_at timestamptz not null default now()
);

create table public.race_events (
  id bigserial primary key,
  car_id uuid not null references public.cars(id) on delete cascade,
  sha text not null,
  kind text not null,
  points int not null,
  message text,
  commentary text,
  created_at timestamptz not null default now(),
  unique (car_id, sha)
);
create index race_events_created_idx on public.race_events (created_at desc);

alter table public.cars enable row level security;
alter table public.race_events enable row level security;
create policy "public read cars" on public.cars for select to anon, authenticated using (true);
create policy "public read race_events" on public.race_events for select to anon, authenticated using (true);

alter publication supabase_realtime add table public.cars, public.race_events;

create or replace function public.recalc_car(p_car uuid) returns void
language sql security invoker set search_path = public as $$
  update public.cars c set
    points = coalesce((select sum(points) from public.race_events where car_id = p_car), 0),
    commits = (select count(*) from public.race_events where car_id = p_car),
    last_checked = now()
  where c.id = p_car;
$$;
revoke execute on function public.recalc_car(uuid) from public, anon, authenticated;
grant execute on function public.recalc_car(uuid) to service_role;
