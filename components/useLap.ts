"use client";

import { useEffect, useState } from "react";

/** Race clock: LAP n/90 from the race start, one lap per minute. Ticks every second on every screen. */
export function useLap(startIso: string, serverNow?: number) {
  const [now, setNow] = useState<number | null>(null);
  useEffect(() => {
    // Correct for a wrong device clock using the server's time at page load.
    const skew = serverNow ? serverNow - Date.now() : 0;
    const tick = () => setNow(Date.now() + (Math.abs(skew) > 5000 ? skew : 0));
    tick();
    const t = setInterval(tick, 1000);
    return () => clearInterval(t);
  }, [serverNow]);
  if (now === null) return { lap: 0, label: "--" };
  const mins = Math.floor((now - Date.parse(startIso)) / 60000);
  if (mins < 0) return { lap: 0, label: "GRID" };
  if (mins >= 90) return { lap: 90, label: "FINISH" };
  return { lap: mins + 1, label: String(mins + 1).padStart(2, "0") };
}
