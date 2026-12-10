import { NextResponse } from "next/server";
import { tick } from "@/lib/race";

export const maxDuration = 60;

async function handle() {
  try {
    return NextResponse.json(await tick());
  } catch (e: any) {
    console.error(e);
    return NextResponse.json({ error: String(e?.message ?? e) }, { status: 500 });
  }
}

export const POST = handle;
export const GET = handle;
