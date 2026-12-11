"use client";

import { useEffect, useState } from "react";
import { raceMinutes, type Race, type RaceStatus } from "@/lib/race-status";

/**
 * Race clock: LAP n/total (one lap per minute) while live, a countdown before
 * lights out, FINISH after. Corrected for a wrong device clock via server time.
 */
export function useRaceClock(race: Pick<Race, "start_at" | "end_at">, serverNow?: number) {
  const [now, setNow] = useState<number | null>(null);
  useEffect(() => {
    const skew = serverNow ? serverNow - Date.now() : 0;
    const tick = () => setNow(Date.now() + (Math.abs(skew) > 5000 ? skew : 0));
    tick();
    const t = setInterval(tick, 1000);
    return () => clearInterval(t);
  }, [serverNow]);

  const total = raceMinutes(race);
  const start = Date.parse(race.start_at);
  const end = Date.parse(race.end_at);
  if (now === null) return { status: "scheduled" as RaceStatus, lap: 0, total, label: "--", countdown: "" };
  if (now < start) {
    const s = Math.ceil((start - now) / 1000);
    const h = Math.floor(s / 3600);
    const m = Math.floor((s % 3600) / 60);
    const sec = s % 60;
    const countdown = (h ? `${h}:${String(m).padStart(2, "0")}` : String(m)) + `:${String(sec).padStart(2, "0")}`;
    return { status: "scheduled" as RaceStatus, lap: 0, total, label: "GRID", countdown };
  }
  if (now >= end) return { status: "finished" as RaceStatus, lap: total, total, label: "FINISH", countdown: "" };
  const lap = Math.min(total, Math.floor((now - start) / 60000) + 1);
  return { status: "live" as RaceStatus, lap, total, label: String(lap).padStart(2, "0"), countdown: "" };
}
