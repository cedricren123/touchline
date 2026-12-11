// Client-safe race info + time-derived status (no cron needed).

export interface Race {
  id: string;
  slug: string;
  name: string;
  start_at: string;
  end_at: string;
  title_banner: string | null;
  sponsors: { name: string; logo_url: string | null }[];
}

export type RaceStatus = "scheduled" | "live" | "finished";

export const PUBLIC_RACE_COLUMNS = "id, slug, name, start_at, end_at, title_banner, sponsors";

export function bannerText(r: Pick<Race, "title_banner" | "name">) {
  return (r.title_banner || r.name).toUpperCase();
}

/** Infield billboard hashtag: the London race keeps its Builder Day tag. */
export function raceHashtag(r: Pick<Race, "slug">) {
  return r.slug === "london" ? "#SUPABASEBUILDERDAY" : "#PITWALL";
}

export function raceStatus(r: Pick<Race, "start_at" | "end_at">, now = Date.now()): RaceStatus {
  if (now < Date.parse(r.start_at)) return "scheduled";
  if (now < Date.parse(r.end_at)) return "live";
  return "finished";
}

export function raceMinutes(r: Pick<Race, "start_at" | "end_at">) {
  return Math.round((Date.parse(r.end_at) - Date.parse(r.start_at)) / 60000);
}
