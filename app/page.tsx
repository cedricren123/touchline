import { connection } from "next/server";
import Landing from "@/components/Landing";
import { supabaseAdmin } from "@/lib/supabase";
import type { Car } from "@/lib/race-types";

export default async function Page() {
  await connection();
  // Showcase: the London cars lapping the hero circuit.
  const { data: race } = await supabaseAdmin().from("races").select("id").eq("slug", "london").maybeSingle();
  const { data } = race
    ? await supabaseAdmin().from("cars").select("*").eq("race_id", race.id).order("points", { ascending: false }).limit(12)
    : { data: [] };
  return <Landing showcase={(data ?? []) as Car[]} />;
}
