import { supabaseAdmin } from "./supabase";
import { getRace } from "./races";
import { totalPoints, type Car, type RaceEvent } from "./race-types";

export interface Results {
  race: NonNullable<Awaited<ReturnType<typeof getRace>>>;
  cars: Car[];
  moments: (RaceEvent & { car: Car })[];
  stats: {
    commits: number;
    mostDrs: { car: Car; n: number } | null;
    mostPits: { car: Car; n: number } | null;
    biggestSpin: { car: Car; n: number } | null;
  };
}

function leaderOf(events: RaceEvent[], kind: string, byId: Map<string, Car>) {
  const counts = new Map<string, number>();
  for (const e of events) if (e.kind === kind) counts.set(e.car_id, (counts.get(e.car_id) ?? 0) + 1);
  let best: { car: Car; n: number } | null = null;
  for (const [id, n] of counts) {
    const car = byId.get(id);
    if (car && (!best || n > best.n)) best = { car, n };
  }
  return best;
}

export async function getResults(slug: string): Promise<Results | null> {
  const race = await getRace(slug);
  if (!race) return null;
  const db = supabaseAdmin();
  const { data: carRows } = await db
    .from("cars")
    .select("id, race_id, repo_full_name, display_name, avatar_url, color, points, commits, last_checked, created_at, livery, decor, owned, coins, spent, fan_count")
    .eq("race_id", race.id);
  const cars = ((carRows ?? []) as Car[]).sort(
    (a, b) => totalPoints(b) - totalPoints(a) || b.points - a.points || b.commits - a.commits || a.created_at.localeCompare(b.created_at),
  );
  const byId = new Map(cars.map((c) => [c.id, c]));
  const { data: evRows } = cars.length
    ? await db.from("race_events").select("*").in("car_id", cars.map((c) => c.id)).order("id", { ascending: false }).limit(1000)
    : { data: [] };
  const events = (evRows ?? []) as RaceEvent[];

  // Top moments: biggest swings first (DRS +10, spins -5…), max 2 per car, with commentary.
  const perCar = new Map<string, number>();
  const moments = [...events]
    .filter((e) => e.commentary)
    .sort((a, b) => Math.abs(b.points) - Math.abs(a.points) || b.id - a.id)
    .filter((e) => {
      const n = perCar.get(e.car_id) ?? 0;
      if (n >= 2) return false;
      perCar.set(e.car_id, n + 1);
      return true;
    })
    .slice(0, 5)
    .map((e) => ({ ...e, car: byId.get(e.car_id)! }))
    .filter((e) => e.car);

  return {
    race,
    cars,
    moments,
    stats: {
      commits: cars.reduce((s, c) => s + c.commits, 0),
      mostDrs: leaderOf(events, "drs", byId),
      mostPits: leaderOf(events, "pit", byId),
      biggestSpin: leaderOf(events, "spin", byId),
    },
  };
}
