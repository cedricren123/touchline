-- Applied to the live project as migration 20261211154317 (race_branding).
alter table public.races
  add column title_banner text,
  add column sponsors jsonb not null default '[]'::jsonb,
  add constraint races_banner_len check (title_banner is null or char_length(title_banner) <= 40),
  add constraint races_sponsors_max check (jsonb_typeof(sponsors) = 'array' and jsonb_array_length(sponsors) <= 6);

grant select (title_banner, sponsors) on public.races to anon, authenticated;

update public.races
  set title_banner = 'SUPABASE BUILDER DAY LONDON',
      sponsors = '[{"name":"SUPABASE","logo_url":null},{"name":"DEVIN","logo_url":null}]'::jsonb
  where slug = 'london';

-- Public bucket for sponsor logos; uploads only via the server (service role). No SVG.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('sponsor-logos', 'sponsor-logos', true, 307200, array['image/png', 'image/jpeg', 'image/webp'])
on conflict (id) do update set public = true, file_size_limit = 307200, allowed_mime_types = array['image/png', 'image/jpeg', 'image/webp'];
