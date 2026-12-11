"use client";

import { useCallback, useEffect, useState } from "react";
import { raceStatus, type Race } from "@/lib/race-status";

interface AdminCar {
  id: string;
  display_name: string;
  repo_full_name: string;
  points: number;
  color: string;
}

export default function Admin({ slug, adminKey }: { slug: string; adminKey: string }) {
  const [race, setRace] = useState<Race | null>(null);
  const [cars, setCars] = useState<AdminCar[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const call = useCallback(
    async (action: string, extra: Record<string, string> = {}) => {
      const res = await fetch("/api/admin", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ slug, key: adminKey, action, ...extra }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error);
      return json;
    },
    [slug, adminKey],
  );

  const load = useCallback(async () => {
    try {
      const j = await call("check");
      setRace(j.race);
      setCars(j.cars);
      setError(null);
    } catch (e: any) {
      setError(e.message);
    }
  }, [call]);

  useEffect(() => {
    load();
    const t = setInterval(load, 15_000);
    return () => clearInterval(t);
  }, [load]);

  async function act(action: string, extra: Record<string, string> = {}, confirmText?: string) {
    if (confirmText && !confirm(confirmText)) return;
    setBusy(true);
    try {
      await call(action, extra);
      await load();
    } catch (e: any) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  }

  const status = race ? raceStatus(race) : null;

  return (
    <main className="flex flex-1 flex-col">
      <div className="kerb" />
      <div className="mx-auto w-full max-w-xl flex-1 px-4 pb-12 pt-8">
        <h1 className="pixel glow-neon text-2xl">RACE CONTROL</h1>
        {error && !race && <p className="mt-6 text-2xl text-[var(--color-hot)]">{error}. Check your organiser link.</p>}
        {race && (
          <>
            <p className="mt-2 text-3xl text-[var(--color-cyan)]">{race.name}</p>
            <p className="text-xl text-white/60">
              {new Date(race.start_at).toLocaleString()} → {new Date(race.end_at).toLocaleTimeString()} ·{" "}
              <span className="pixel text-[10px] text-[var(--color-neon)]">{status?.toUpperCase()}</span>
            </p>
            <div className="mt-4 flex flex-wrap gap-2">
              <a href={`/r/${slug}`} className="pixel border-4 border-white px-3 py-2 text-[10px] hover:bg-white hover:text-black">JOIN PAGE</a>
              <a href={`/r/${slug}/live`} className="pixel border-4 border-white px-3 py-2 text-[10px] hover:bg-white hover:text-black">PROJECTOR</a>
              <a href={`/r/${slug}/results`} className="pixel border-4 border-white px-3 py-2 text-[10px] hover:bg-white hover:text-black">RESULTS</a>
            </div>

            {status !== "finished" && (
              <button
                disabled={busy}
                onClick={() => act("end", {}, "End the race now? Scores freeze after the final tick.")}
                className="btn-arcade mt-6 w-full px-4 py-4 text-sm"
              >
                🏁 END RACE NOW
              </button>
            )}

            <h2 className="pixel mt-8 text-xs">GRID · {cars.length} CARS</h2>
            <ul className="mt-2 space-y-1">
              {cars.map((c) => (
                <li key={c.id} className="flex items-center gap-2 border-2 border-black bg-[var(--color-tarmac)] p-2 text-2xl">
                  <span className="h-6 w-2" style={{ background: c.color }} />
                  <span className="min-w-0 flex-1 truncate">
                    {c.display_name} <span className="text-white/40">{c.repo_full_name}</span>
                  </span>
                  <span className="text-[var(--color-neon)]">{c.points}</span>
                  <button
                    disabled={busy}
                    onClick={() => act("remove", { carId: c.id }, `Remove ${c.display_name} from the race?`)}
                    className="pixel border-2 border-[var(--color-hot)] px-2 py-1 text-[8px] text-[var(--color-hot)] hover:bg-[var(--color-hot)] hover:text-white"
                  >
                    REMOVE
                  </button>
                </li>
              ))}
              {!cars.length && <li className="text-xl text-white/50">No cars yet.</li>}
            </ul>
            {error && <p className="mt-4 text-xl text-[var(--color-hot)]">{error}</p>}
          </>
        )}
      </div>
      <div className="kerb" />
    </main>
  );
}
