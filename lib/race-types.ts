export type Kind = "drs" | "tyres" | "pit" | "spin" | "track_limits" | "lap";

export interface Car {
  id: string;
  race_id: string;
  repo_full_name: string;
  display_name: string;
  avatar_url: string | null;
  color: string;
  points: number;
  commits: number;
  last_checked: string | null;
  created_at: string;
  livery: string;
  decor: string[];
  owned: string[];
  coins: number;
  spent: number;
  fan_count: number;
}

export interface FanBoost {
  id: number;
  car_id: string;
  device_id: string;
  created_at: string;
}

export interface RaceEvent {
  id: number;
  car_id: string;
  sha: string;
  kind: Kind;
  points: number;
  message: string | null;
  commentary: string | null;
  created_at: string;
}

export const KIND_LABEL: Record<Kind, string> = {
  drs: "DRS",
  tyres: "NEW TYRES",
  pit: "PIT STOP",
  spin: "SPIN",
  track_limits: "TRACK LIMITS",
  lap: "LAP",
};

/** Fan points: +0.2 per boost, capped at 10% of code points (0 code points = no fan points). */
export function fanPoints(c: { points: number; fan_count?: number }) {
  if (c.points <= 0) return 0;
  return Math.round(Math.min((c.fan_count ?? 0) * 0.2, c.points * 0.1) * 10) / 10;
}
export function fanCap(c: { points: number }) {
  return Math.max(0, c.points * 0.1);
}
export function totalPoints(c: { points: number; fan_count?: number }) {
  return Math.round((c.points + fanPoints(c)) * 10) / 10;
}
