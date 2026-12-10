import { NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase";
import { gh, parseRepo, PALETTE, tick } from "@/lib/race";

// Edit key for a car: joining with the repo in your browser lets you customise it.
async function claim(db: ReturnType<typeof supabaseAdmin>, carId: string): Promise<string | null> {
  const token = crypto.randomUUID() + crypto.randomUUID();
  await db.from("car_secrets").upsert({ car_id: carId, token }, { onConflict: "car_id", ignoreDuplicates: true });
  const { data } = await db.from("car_secrets").select("token").eq("car_id", carId).single();
  return data?.token ?? null;
}

export const maxDuration = 60;

export async function POST(req: Request) {
  const body = await req.json().catch(() => ({}));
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

  const { data: existing } = await db.from("cars").select("*").eq("repo_full_name", key).maybeSingle();
  if (existing) return NextResponse.json({ car: existing, existing: true, token: await claim(db, existing.id) });

  const { count } = await db.from("cars").select("id", { count: "exact", head: true });
  const { error } = await db
    .from("cars")
    .upsert(
      {
        repo_full_name: key,
        display_name: repo.owner?.login ?? key.split("/")[0],
        avatar_url: repo.owner?.avatar_url ?? null,
        color: PALETTE[(count ?? 0) % PALETTE.length],
      },
      { onConflict: "repo_full_name", ignoreDuplicates: true },
    );
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  const { data: car } = await db.from("cars").select("*").eq("repo_full_name", key).single();
  await tick([car.id], true).catch((e) => console.error(e));
  const { data: fresh } = await db.from("cars").select("*").eq("id", car.id).single();
  return NextResponse.json({ car: fresh, token: await claim(db, car.id) });
}
