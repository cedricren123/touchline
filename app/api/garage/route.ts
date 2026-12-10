import { NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase";
import { ALL_ITEMS, DECOR, LIVERIES, MAX_DECOR, balance } from "@/lib/shop";

const LIVERY_IDS = new Set(LIVERIES.map((l) => l.id));
const DECOR_IDS = new Set(DECOR.map((d) => d.id));

export async function POST(req: Request) {
  const body = await req.json().catch(() => ({}));
  const { carId, token, action, item, color } = body as Record<string, string>;
  if (!carId || !token) return NextResponse.json({ error: "Join the grid first." }, { status: 401 });

  const db = supabaseAdmin();
  const { data: secret } = await db.from("car_secrets").select("token").eq("car_id", carId).maybeSingle();
  if (!secret || secret.token !== token) return NextResponse.json({ error: "That's not your car!" }, { status: 403 });

  const { data: car } = await db.from("cars").select("*").eq("id", carId).single();
  if (!car) return NextResponse.json({ error: "Car not found" }, { status: 404 });

  let patch: Record<string, unknown> = {};

  if (action === "color") {
    if (!/^#[0-9a-f]{6}$/i.test(color ?? "")) return NextResponse.json({ error: "Bad colour" }, { status: 400 });
    patch = { color: color.toLowerCase() };
  } else if (action === "buy") {
    const it = ALL_ITEMS.get(item);
    if (!it) return NextResponse.json({ error: "Unknown item" }, { status: 400 });
    if (car.owned.includes(item)) return NextResponse.json({ error: "You already own that" }, { status: 400 });
    if (balance(car) < it.price) return NextResponse.json({ error: "Not enough coins. Push more code!" }, { status: 400 });
    // Optimistic concurrency: only apply if spent hasn't changed underneath us.
    const owned = [...car.owned, item];
    const extra = LIVERY_IDS.has(item) ? { livery: item } : { decor: [...car.decor, item].slice(-MAX_DECOR) };
    const { data, error } = await db
      .from("cars")
      .update({ spent: car.spent + it.price, owned, ...extra })
      .eq("id", carId)
      .eq("spent", car.spent)
      .select()
      .maybeSingle();
    if (error || !data) return NextResponse.json({ error: "Try again" }, { status: 409 });
    return NextResponse.json({ car: data });
  } else if (action === "equip") {
    if (!car.owned.includes(item) && item !== "solid") return NextResponse.json({ error: "Buy it first" }, { status: 400 });
    if (LIVERY_IDS.has(item)) patch = { livery: item };
    else if (DECOR_IDS.has(item)) {
      const on = car.decor.includes(item);
      patch = { decor: on ? car.decor.filter((d: string) => d !== item) : [...car.decor, item].slice(-MAX_DECOR) };
    } else return NextResponse.json({ error: "Unknown item" }, { status: 400 });
  } else {
    return NextResponse.json({ error: "Unknown action" }, { status: 400 });
  }

  const { data, error } = await db.from("cars").update(patch).eq("id", carId).select().single();
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ car: data });
}
