import { NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase";
import { verifyAdmin } from "@/lib/races";
import { raceStatus } from "@/lib/race-status";
import { cleanBanner, cleanSponsors } from "@/lib/branding";

// Organiser actions. Key is checked against the stored hash on every call.
export async function POST(req: Request) {
  const { slug, key, action, carId, title_banner, sponsors } = await req.json().catch(() => ({}));
  const race = await verifyAdmin(String(slug ?? ""), String(key ?? ""));
  if (!race) return NextResponse.json({ error: "Invalid organiser key" }, { status: 403 });
  const db = supabaseAdmin();

  if (action === "check") {
    const { data: cars } = await db.from("cars").select("id, display_name, repo_full_name, points, color").eq("race_id", race.id).order("points", { ascending: false });
    return NextResponse.json({ race, cars: cars ?? [] });
  }

  if (action === "end") {
    if (raceStatus(race) === "finished") return NextResponse.json({ error: "Race already finished" }, { status: 400 });
    const now = new Date();
    // Keep start < end (DB check); a scheduled race that's ended starts now too.
    const start = Date.parse(race.start_at) < now.getTime() ? race.start_at : new Date(now.getTime() - 1000).toISOString();
    const { error } = await db.from("races").update({ end_at: now.toISOString(), start_at: start, status: "finished" }).eq("id", race.id);
    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    return NextResponse.json({ ok: true });
  }

  if (action === "branding") {
    const clean = cleanSponsors(sponsors);
    if (typeof clean === "string") return NextResponse.json({ error: clean }, { status: 400 });
    const { error } = await db
      .from("races")
      .update({ title_banner: cleanBanner(title_banner, race.name), sponsors: clean })
      .eq("id", race.id);
    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    return NextResponse.json({ ok: true });
  }

  if (action === "remove") {
    const { error } = await db.from("cars").delete().eq("id", String(carId ?? "")).eq("race_id", race.id);
    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    return NextResponse.json({ ok: true });
  }

  return NextResponse.json({ error: "Unknown action" }, { status: 400 });
}
