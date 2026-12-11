"use client";

import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import { fanCap, fanPoints, totalPoints, type Car, type RaceEvent } from "@/lib/race-types";
import { balance } from "@/lib/shop";
import Garage, { CarPreview } from "./Garage";
import { setMine, useMyCar } from "./myCar";
import type { Race } from "@/lib/race-status";

const WARMUP = ["WARMING TYRES…", "FUELLING UP…", "CHECKING THE TELEMETRY…", "LINING UP ON THE GRID…"];

export default function JoinPanel({
  race,
  cars,
  events,
  onBoost,
  pops = {},
  cooling = false,
}: {
  race: Race;
  cars: Car[];
  events: RaceEvent[];
  onBoost?: (carId: string) => void;
  pops?: Record<string, number>;
  cooling?: boolean;
}) {
  const carId = useMyCar(race.id);
  const [repo, setRepo] = useState("");
  const [loading, setLoading] = useState(false);
  const [warm, setWarm] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [count, setCount] = useState<string | null>(null);
  const [myLine, setMyLine] = useState<RaceEvent | null>(null);
  const [garage, setGarage] = useState(false);
  const [welcome, setWelcome] = useState(false);

  useEffect(() => {
    if (!loading) return;
    const t = setInterval(() => setWarm((w) => (w + 1) % WARMUP.length), 1600);
    return () => clearInterval(t);
  }, [loading]);

  // Desktop: spacebar boosts your own car (not while typing).
  useEffect(() => {
    if (!carId || !onBoost) return;
    const onKey = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName;
      if (e.code !== "Space" || tag === "INPUT" || tag === "TEXTAREA" || tag === "BUTTON") return;
      e.preventDefault();
      onBoost(carId);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [carId, onBoost]);

  // My latest commentary: from live events if present, otherwise fetch once.
  useEffect(() => {
    if (!carId) return;
    const live = events.find((e) => e.car_id === carId);
    if (live) return setMyLine(live);
    supabase
      .from("race_events")
      .select("*")
      .eq("car_id", carId)
      .order("id", { ascending: false })
      .limit(1)
      .maybeSingle()
      .then(({ data }) => data && setMyLine(data as RaceEvent));
  }, [carId, events]);

  async function join(e: React.FormEvent) {
    e.preventDefault();
    if (!repo.trim() || loading) return;
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/join", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ repo, race: race.slug }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Engine failure. Try again!");
      for (const step of ["3", "2", "1", "GO!"]) {
        setCount(step);
        await new Promise((r) => setTimeout(r, 750));
      }
      setCount(null);
      setMine(race.id, json.car.id, json.token);
      setWelcome(true);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  const pos = carId ? cars.findIndex((c) => c.id === carId) : -1;

  // Open the garage once the freshly joined car shows up in the live standings.
  useEffect(() => {
    if (welcome && pos >= 0) setGarage(true);
  }, [welcome, pos]);
  const me = pos >= 0 ? cars[pos] : null;
  const ahead = pos > 0 ? cars[pos - 1] : null;

  return (
    <>
      {count && (
        <div className="fixed inset-0 z-50 grid place-items-center bg-black/85">
          <div key={count} className={`count-pop pixel text-7xl sm:text-9xl ${count === "GO!" ? "text-[var(--color-lime)]" : "glow-neon"}`}>
            {count}
          </div>
        </div>
      )}
      {garage && me && (
        <Garage
          car={me}
          raceSlug={race.slug}
          welcome={welcome}
          onClose={() => {
            setGarage(false);
            setWelcome(false);
          }}
        />
      )}

      {me ? (
        <section className="pixel-box w-full bg-[var(--color-tarmac)] p-4 sm:p-5">
          <div className="flex items-center justify-between gap-3">
            <div className="min-w-0">
              <div className="truncate text-xl text-white/60">{me.repo_full_name}</div>
              <div className="pixel truncate text-sm uppercase sm:text-base">{me.display_name}</div>
            </div>
            <div className="shrink-0 bg-[#0e3d1f] px-1">
              <CarPreview look={{ color: me.color, livery: me.livery, decor: me.decor }} scale={3} />
            </div>
          </div>
          <div className="mt-4 grid grid-cols-4 gap-2 text-center">
            <Stat label="POS" value={`P${pos + 1}`} hot />
            <Stat label="PTS" value={String(totalPoints(me))} />
            <Stat label="GAP" value={ahead ? `-${Math.round((totalPoints(ahead) - totalPoints(me)) * 10) / 10}` : "LEAD"} />
            <Stat label="COINS" value={String(balance(me))} />
          </div>
          {myLine?.commentary && (
            <p className="mt-4 border-l-4 border-[var(--color-cyan)] pl-3 text-2xl leading-tight text-white/90">
              “{myLine.commentary}”
            </p>
          )}
          {onBoost && (
            <div className="mt-4">
              <button
                onClick={() => onBoost(me.id)}
                className={`pixel relative w-full border-4 border-white py-5 text-base shadow-[6px_6px_0_#000] transition active:translate-x-1 active:translate-y-1 active:shadow-[2px_2px_0_#000] sm:text-lg ${
                  cooling ? "bg-[#0a6b7a] text-white/70" : "bg-[var(--color-cyan)] text-black"
                }`}
              >
                ⚡ TAP TO BOOST ⚡
                {pops[me.id] && <span key={pops[me.id]} className="boost-pop !text-sm">+0.2</span>}
              </button>
              <div className="mt-2 flex items-center gap-2 text-lg text-white/60">
                <span>FANS</span>
                <div className="h-3 flex-1 border-2 border-white/40 bg-black">
                  <div
                    className="h-full bg-[var(--color-cyan)] transition-all"
                    style={{ width: `${fanCap(me) > 0 ? Math.min(100, (fanPoints(me) / fanCap(me)) * 100) : 0}%` }}
                  />
                </div>
                <span className="tabular-nums">
                  {fanPoints(me)}/{Math.round(fanCap(me) * 10) / 10}
                </span>
              </div>
              <p className="hidden text-center text-lg text-white/40 sm:block">or press SPACE · fan points capped at 10% of your code points</p>
            </div>
          )}
          <button onClick={() => setGarage(true)} className="btn-arcade mt-4 w-full px-4 py-3 text-xs sm:text-sm">
            🔧 GARAGE · CUSTOMISE YOUR CAR
          </button>
          <p className="pixel mt-4 text-center text-[10px] text-[var(--color-neon)] sm:text-xs">
            <span className="blink">►</span> PUSH CODE TO OVERTAKE
          </p>
          <button
            onClick={() => setMine(race.id, null)}
            className="mt-3 w-full text-lg text-white/40 underline hover:text-white"
          >
            not your car? switch repo
          </button>
        </section>
      ) : (
        <form onSubmit={join} className="w-full">
          <label htmlFor="repo" className="pixel mb-3 block text-[10px] text-white/70 sm:text-xs">
            PASTE YOUR GITHUB REPO
          </label>
          <input
            id="repo"
            value={repo}
            onChange={(e) => setRepo(e.target.value)}
            placeholder="github.com/you/your-hack"
            autoCapitalize="off"
            autoCorrect="off"
            spellCheck={false}
            disabled={loading}
            className="w-full border-4 border-white bg-black px-4 py-3 text-3xl text-[var(--color-cyan)] outline-none placeholder:text-white/30 focus:border-[var(--color-neon)]"
          />
          <button type="submit" disabled={loading || !repo.trim()} className="btn-arcade mt-4 w-full px-4 py-4 text-sm sm:text-base">
            {loading ? WARMUP[warm] : "JOIN THE GRID ►"}
          </button>
          <p className="mt-3 min-h-7 text-center text-2xl" aria-live="polite">
            {error && <span className="text-[var(--color-hot)]">{error}</span>}
          </p>
        </form>
      )}
    </>
  );
}

function Stat({ label, value, hot }: { label: string; value: string; hot?: boolean }) {
  return (
    <div className="border-2 border-black bg-black py-2">
      <div className="text-lg text-white/50">{label}</div>
      <div className={`pixel text-base sm:text-xl ${hot ? "glow-neon" : "text-white"}`}>{value}</div>
    </div>
  );
}
