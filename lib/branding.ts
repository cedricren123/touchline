// Per-race trackside branding: shared types + server-side validation.

export interface Sponsor {
  name: string;
  logo_url: string | null;
}

export const MAX_SPONSORS = 6;
export const MAX_SPONSOR_NAME = 20;
export const MAX_BANNER = 40;

export function logoPrefix() {
  return `${process.env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/public/sponsor-logos/`;
}

export function cleanBanner(input: unknown, fallback: string) {
  const s = String(input ?? "").replace(/\s+/g, " ").trim().slice(0, MAX_BANNER);
  return s || fallback.slice(0, MAX_BANNER);
}

/** Returns sanitised sponsors, or an error string. Logos must come from our own bucket. */
export function cleanSponsors(input: unknown): Sponsor[] | string {
  if (input == null) return [];
  if (!Array.isArray(input)) return "Sponsors must be a list";
  if (input.length > MAX_SPONSORS) return `Up to ${MAX_SPONSORS} sponsors`;
  const out: Sponsor[] = [];
  for (const raw of input) {
    const name = String(raw?.name ?? "").replace(/\s+/g, " ").trim().slice(0, MAX_SPONSOR_NAME);
    const logo = raw?.logo_url ? String(raw.logo_url) : null;
    if (!name) continue;
    if (logo && (!logo.startsWith(logoPrefix()) || logo.includes(".."))) return "Logos must be uploaded through PIT WALL";
    out.push({ name, logo_url: logo });
  }
  return out;
}
