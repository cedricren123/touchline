import { NextResponse } from "next/server";
import { tickLive } from "@/lib/race";
import { getRace } from "@/lib/races";

export const maxDuration = 60;

// POST {race: slug} ticks that race (if live) and returns its public info, so
// open pages also learn about an early finish. Without a slug, ticks all live races.
async function handle(req: Request) {
  try {
    const body = req.method === "POST" ? await req.json().catch(() => ({})) : {};
    const slug = typeof body.race === "string" ? body.race : undefined;
    const result = await tickLive(slug);
    const race = slug ? await getRace(slug) : null;
    return NextResponse.json({ ...result, race, now: Date.now() });
  } catch (e: any) {
    console.error(e);
    return NextResponse.json({ error: String(e?.message ?? e) }, { status: 500 });
  }
}

export const POST = handle;
export const GET = handle;
