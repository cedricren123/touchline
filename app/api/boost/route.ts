import { NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase";

export async function POST(req: Request) {
  const { car_id, device_id } = await req.json().catch(() => ({}));
  if (typeof car_id !== "string" || !/^[0-9a-f-]{36}$/i.test(car_id))
    return NextResponse.json({ error: "Bad car" }, { status: 400 });
  if (typeof device_id !== "string" || device_id.length < 8 || device_id.length > 64)
    return NextResponse.json({ error: "Bad device" }, { status: 400 });

  const { data, error } = await supabaseAdmin().rpc("fan_boost", { p_car: car_id, p_device: device_id });
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  if (!data) return NextResponse.json({ ok: false, error: "Easy tiger! 1 boost per second." }, { status: 429 });
  return NextResponse.json({ ok: true });
}
