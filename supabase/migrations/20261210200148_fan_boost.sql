-- Applied to the live project as migration 20261210200148 (fan_boost).
alter table public.cars add column fan_count int not null default 0;

create table public.fan_boosts (
  id bigserial primary key,
  car_id uuid not null references public.cars(id) on delete cascade,
  device_id text not null,
  created_at timestamptz not null default now()
);
create index fan_boosts_device_idx on public.fan_boosts (device_id, created_at desc);
alter table public.fan_boosts enable row level security;
create policy "public read fan_boosts" on public.fan_boosts for select to anon, authenticated using (true);
alter publication supabase_realtime add table public.fan_boosts;

-- Rate-limit state per device (server only).
create table public.fan_devices (
  device_id text primary key,
  last timestamptz not null
);
alter table public.fan_devices enable row level security;

-- Atomic: at most 1 boost per second per device, even under concurrent requests.
create or replace function public.fan_boost(p_car uuid, p_device text) returns boolean
language plpgsql security invoker set search_path = public as $$
begin
  if not exists (select 1 from cars where id = p_car) then return false; end if;
  insert into fan_devices (device_id, last) values (p_device, now())
    on conflict (device_id) do update set last = now()
    where fan_devices.last <= now() - interval '1 second';
  if not found then return false; end if;
  insert into fan_boosts (car_id, device_id) values (p_car, p_device);
  update cars set fan_count = fan_count + 1 where id = p_car;
  return true;
end;
$$;
revoke execute on function public.fan_boost(uuid, text) from public, anon, authenticated;
grant execute on function public.fan_boost(uuid, text) to service_role;
