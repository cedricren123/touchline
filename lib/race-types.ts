export type Kind = "drs" | "tyres" | "pit" | "spin" | "track_limits" | "lap";

export interface Car {
  id: string;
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
