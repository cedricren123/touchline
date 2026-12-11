-- Applied to the live project as migration 20261210190619 (create_matches).
create table public.matches (
  id uuid primary key default gen_random_uuid(),
  repo_full_name text unique not null,
  owner_avatar text,
  data jsonb,
  goals int default 0,
  commits int default 0,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);
alter table public.matches enable row level security;
create policy "public read matches" on public.matches for select to anon, authenticated using (true);
alter publication supabase_realtime add table public.matches;
