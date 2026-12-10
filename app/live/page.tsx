import type { Metadata } from "next";
import { connection } from "next/server";
import Live from "@/components/Live";
import { raceStart } from "@/lib/race";

export const metadata: Metadata = { title: "PIT WALL — LIVE" };

export default async function LivePage() {
  await connection(); // read MATCH_START at request time
  return <Live start={raceStart().toISOString()} serverNow={Date.now()} />;
}
