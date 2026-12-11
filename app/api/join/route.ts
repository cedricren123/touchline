import { NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase";
import { gh, parseRepo, PALETTE, tickRace } from "@/lib/race";
import { LIMITS, getRace } from "@/lib/races";
import { raceStatus } from "@/lib/race-status";

export const maxDuration = 60;

// Edit key for a car: joining with the repo in your browser lets you customise it.
async function claim(db: ReturnType<typeof supabaseAdmin>, carId: string): Promise<string | null> {
  const token = crypto.randomUUID() + crypto.randomUUID();
  await db.from("car_secrets").upsert({ car_id: carId, token }, { onConflict: "car_id", ignoreDuplicates: true });
  const { data } = await db.from("car_secrets").select("token").eq("car_id", carId).single();
  return data?.token ?? null;
}

export async function POST(req: Request) {
  const body = await req.json().catch(() => ({}));
  const race = await getRace(String(body.race ?? ""));
  if (!race) return NextResponse.json({ error: "Race not found" }, { status: 404 });
  const status = raceStatus(race);
  if (status === "finished") return NextResponse.json({ error: "This race has finished." }, { status: 400 });

  const parsed = parseRepo(body.repo);
  if (!parsed) return NextResponse.json({ error: "Paste a GitHub URL or owner/repo" }, { status: 400 });

  let repo: any;
  try {
    repo = await gh(`/repos/${parsed}`);
  } catch {
    return NextResponse.json({ error: "Can't find that repo. Is it public?" }, { status: 404 });
  }
  if (repo.private) return NextResponse.json({ error: "That repo is private. Public repos only!" }, { status: 400 });

  const db = supabaseAdmin();
  const key = String(repo.full_name).toLowerCase();

  const { data: existing } = await db.from("cars").select("*").eq("race_id", race.id).eq("repo_full_name", key).maybeSingle();
  if (existing) return NextResponse.json({ car: existing, existing: true, token: await claim(db, existing.id) });

  const { count } = await db.from("cars").select("id", { count: "exact", head: true }).eq("race_id", race.id);
  if ((count ?? 0) >= LIMITS.carsPerRace)
    return NextResponse.json({ error: `The grid is full (${LIMITS.carsPerRace} cars max).` }, { status: 400 });

  const { error } = await db.from("cars").upsert(
    {
      race_id: race.id,
      repo_full_name: key,
      display_name: repo.owner?.login ?? key.split("/")[0],
      avatar_url: repo.owner?.avatar_url ?? null,
      color: PALETTE[(count ?? 0) % PALETTE.length],
    },
    { onConflict: "race_id,repo_full_name", ignoreDuplicates: true },
  );
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  const { data: car } = await db.from("cars").select("*").eq("race_id", race.id).eq("repo_full_name", key).single();
  if (status === "live") await tickRace(race, [car.id], true).catch((e) => console.error(e));
  const { data: fresh } = await db.from("cars").select("*").eq("id", car.id).single();
  return NextResponse.json({ car: fresh, token: await claim(db, car.id) });
}
