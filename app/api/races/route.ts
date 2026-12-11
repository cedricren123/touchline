import { NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase";
import { LIMITS, clientIp, newAdminKey, newSlug, sha256 } from "@/lib/races";
import { cleanBanner, cleanSponsors } from "@/lib/branding";

export async function POST(req: Request) {
  const body = await req.json().catch(() => ({}));
  const name = String(body.name ?? "").trim().slice(0, 60) || "Hack Night Grand Prix";
  const minutes = Math.round(Number(body.duration));
  if (!Number.isFinite(minutes) || minutes < LIMITS.minMinutes || minutes > LIMITS.maxMinutes)
    return NextResponse.json({ error: `Race length must be ${LIMITS.minMinutes}–${LIMITS.maxMinutes} minutes` }, { status: 400 });

  const sponsors = cleanSponsors(body.sponsors);
  if (typeof sponsors === "string") return NextResponse.json({ error: sponsors }, { status: 400 });
  const title_banner = cleanBanner(body.title_banner, name);

  const now = Date.now();
  let start = now;
  if (body.start && body.start !== "now") {
    start = Date.parse(body.start);
    if (!Number.isFinite(start)) return NextResponse.json({ error: "Bad start time" }, { status: 400 });
    if (start < now - 5 * 60_000) return NextResponse.json({ error: "Start time is in the past" }, { status: 400 });
    if (start > now + 30 * 24 * 3600_000) return NextResponse.json({ error: "Start within the next 30 days" }, { status: 400 });
  }

  const db = supabaseAdmin();
  const ipHash = sha256("pitwall:" + clientIp(req));
  const { count } = await db
    .from("races")
    .select("id", { count: "exact", head: true })
    .eq("creator_ip_hash", ipHash)
    .gte("created_at", new Date(now - 3600_000).toISOString());
  if ((count ?? 0) >= LIMITS.createsPerIpPerHour)
    return NextResponse.json({ error: "Too many races from your network. Try again in an hour." }, { status: 429 });

  const adminKey = newAdminKey();
  for (let attempt = 0; attempt < 5; attempt++) {
    const slug = newSlug();
    const { error } = await db.from("races").insert({
      slug,
      name,
      start_at: new Date(start).toISOString(),
      end_at: new Date(start + minutes * 60_000).toISOString(),
      admin_key_hash: sha256(adminKey),
      title_banner,
      sponsors,
      creator_ip_hash: ipHash,
      status: start <= now ? "live" : "scheduled",
    });
    if (!error) return NextResponse.json({ slug, adminKey, name });
    if (error.code !== "23505") return NextResponse.json({ error: error.message }, { status: 500 });
  }
  return NextResponse.json({ error: "Couldn't find a free race code, try again" }, { status: 500 });
}
