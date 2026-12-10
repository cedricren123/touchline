import { connection } from "next/server";
import Home from "@/components/Home";
import { raceStart } from "@/lib/race";

export default async function Page() {
  await connection(); // read MATCH_START at request time
  return <Home start={raceStart().toISOString()} serverNow={Date.now()} />;
}
