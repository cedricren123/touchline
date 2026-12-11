// Client-safe race info + time-derived status (no cron needed).

export interface Race {
  id: string;
  slug: string;
  name: string;
  start_at: string;
  end_at: string;
}

export type RaceStatus = "scheduled" | "live" | "finished";

export const PUBLIC_RACE_COLUMNS = "id, slug, name, start_at, end_at";

export function raceStatus(r: Pick<Race, "start_at" | "end_at">, now = Date.now()): RaceStatus {
  if (now < Date.parse(r.start_at)) return "scheduled";
  if (now < Date.parse(r.end_at)) return "live";
  return "finished";
}

export function raceMinutes(r: Pick<Race, "start_at" | "end_at">) {
  return Math.round((Date.parse(r.end_at) - Date.parse(r.start_at)) / 60000);
}
