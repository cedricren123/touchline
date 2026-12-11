-- Applied to the live project as migration 20261210195354 (garage_and_coins).
alter table public.cars
  add column livery text not null default 'solid',
  add column decor text[] not null default '{}',
  add column owned text[] not null default '{solid}',
  add column coins int not null default 20,
  add column spent int not null default 0;

-- Owner keys for customization. RLS on with no policies: invisible to anon/authenticated.
create table public.car_secrets (
  car_id uuid primary key references public.cars(id) on delete cascade,
  token text not null,
  created_at timestamptz not null default now()
);
alter table public.car_secrets enable row level security;

create or replace function public.recalc_car(p_car uuid) returns void
language sql security invoker set search_path = public as $$
  update public.cars c set
    points = coalesce((select sum(points) from public.race_events where car_id = p_car), 0),
    commits = (select count(*) from public.race_events where car_id = p_car),
    coins = 20 + coalesce((select sum(greatest(points, 0)) from public.race_events where car_id = p_car), 0),
    last_checked = now()
  where c.id = p_car;
$$;
revoke execute on function public.recalc_car(uuid) from public, anon, authenticated;
grant execute on function public.recalc_car(uuid) to service_role;

update public.cars set coins = 20 + coalesce((select sum(greatest(points,0)) from public.race_events e where e.car_id = cars.id), 0);
