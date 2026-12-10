"use client";

import { useEffect, useRef, useState } from "react";
import { QRCodeSVG } from "qrcode.react";
import { useRace } from "./useRace";
import TimingTower from "./TimingTower";
import PixelCar from "./PixelCar";
import { KIND_LABEL, type Car, type Kind, type RaceEvent } from "@/lib/race-types";

const KIND_COLOR: Record<Kind, string> = {
  drs: "var(--color-lime)",
  tyres: "var(--color-cyan)",
  pit: "#ff8c00",
  spin: "var(--color-hot)",
  track_limits: "var(--color-neon)",
  lap: "#ffffff",
};

function speak(text: string) {
  if (!("speechSynthesis" in window)) return;
  const u = new SpeechSynthesisUtterance(text);
  u.lang = "en-GB";
  const voices = window.speechSynthesis.getVoices();
  const v = voices.find((x) => x.lang === "en-GB" && /daniel|arthur|male/i.test(x.name)) ?? voices.find((x) => x.lang === "en-GB");
  if (v) u.voice = v;
  u.rate = 1.1;
  window.speechSynthesis.speak(u);
}

function useLap(startIso: string) {
  const [now, setNow] = useState<number | null>(null);
  useEffect(() => {
    setNow(Date.now());
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);
  if (now === null) return { lap: 0, label: "--" };
  const mins = Math.floor((now - Date.parse(startIso)) / 60000);
  if (mins < 0) return { lap: 0, label: "GRID" };
  if (mins >= 90) return { lap: 90, label: "FINISH" };
  return { lap: mins + 1, label: String(mins + 1).padStart(2, "0") };
}

/** Per-car transient effect, triggered by the latest event for that car. */
function useCarFx(latest: RaceEvent | null) {
  const [fx, setFx] = useState<Record<string, { kind: Kind; key: number }>>({});
  useEffect(() => {
    if (!latest) return;
    setFx((f) => ({ ...f, [latest.car_id]: { kind: latest.kind, key: latest.id } }));
    const t = setTimeout(() => setFx((f) => {
      const n = { ...f };
      if (n[latest.car_id]?.key === latest.id) delete n[latest.car_id];
      return n;
    }), 4000);
    return () => clearTimeout(t);
  }, [latest]);
  return fx;
}

function Lane({ car, pos, leader, fx }: { car: Car; pos: number; leader: number; fx?: { kind: Kind; key: number } }) {
  // Position on the track: 0..1 relative to leader (leader sits near the line).
  const pct = leader > 0 ? Math.max(0, car.points) / leader : 0;
  const [paused, setPaused] = useState(false);
  const [shown, setShown] = useState(pct);

  // Pit stop: hold the car still for a moment before it moves up.
  useEffect(() => {
    if (fx?.kind === "pit") {
      setPaused(true);
      const t = setTimeout(() => {
        setPaused(false);
        setShown(pct);
      }, 1800);
      return () => clearTimeout(t);
    }
    if (!paused) setShown(pct);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pct, fx?.key]);

  return (
    <div className="relative flex h-full items-center border-b-2 border-dashed border-white/15">
      <div className="pixel absolute left-2 z-10 text-sm text-white/40">{pos}</div>
      <div
        className="absolute top-1/2 flex items-center"
        style={{
          left: `calc(3.5rem + ${shown} * (100% - 3.5rem - 400px))`,
          transform: "translateY(-50%)",
          transition: "left 2.2s cubic-bezier(.25,.8,.25,1)",
        }}
      >
        {fx?.kind === "drs" && (
          <div key={fx.key} className="speed-lines absolute -left-14 flex flex-col gap-1.5">
            <span className="block h-1 w-12 bg-[var(--color-lime)]" />
            <span className="ml-4 block h-1 w-8 bg-white" />
            <span className="block h-1 w-12 bg-[var(--color-lime)]" />
          </div>
        )}
        <div key={fx?.kind === "spin" ? fx.key : "car"} className={fx?.kind === "spin" ? "spin360" : "car-idle"}>
          <PixelCar color={car.color} size={112} />
        </div>
        {car.avatar_url && (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={car.avatar_url} alt="" className="ml-1 h-9 w-9 border-2 border-white [image-rendering:pixelated]" />
        )}
        <span className="ml-2 max-w-52 truncate text-3xl uppercase" style={{ color: car.color }}>
          {car.display_name}
        </span>
        {fx?.kind === "pit" && <span className="ml-2 text-3xl">🔧</span>}
        {fx?.kind === "track_limits" && <span className="ml-2 text-3xl">🟨</span>}
      </div>
    </div>
  );
}

export default function Live({ start }: { start: string }) {
  const { cars, events, latest } = useRace({ eventLimit: 12 });
  const [voice, setVoice] = useState(false);
  const voiceRef = useRef(voice);
  voiceRef.current = voice;
  const fx = useCarFx(latest);
  const { label } = useLap(start);
  const [origin, setOrigin] = useState("");
  useEffect(() => setOrigin(window.location.origin), []);

  useEffect(() => {
    if (latest?.commentary && voiceRef.current) speak(latest.commentary);
  }, [latest]);

  const grid = cars.slice(0, 12);
  const leader = Math.max(1, grid[0]?.points ?? 1);
  const byId = new Map(cars.map((c) => [c.id, c]));
  const [newest, ...older] = events;

  return (
    <main className="flex h-screen flex-col overflow-hidden">
      <div className="kerb" />
      {/* Top bar */}
      <header className="flex items-center justify-between gap-6 border-b-4 border-white bg-black px-6 py-3">
        <div className="flex items-center gap-5">
          <div className="chequer h-10 w-16" />
          <h1 className="pixel glow-neon text-4xl">PIT WALL</h1>
          <span className="pixel text-sm text-[var(--color-hot)]">YOUR CODE IS RACING</span>
        </div>
        <div className="flex items-center gap-6">
          <button
            onClick={() => {
              const n = !voice;
              setVoice(n);
              if (!n) window.speechSynthesis?.cancel();
              else speak("Welcome to the pit wall! Lights out and away we go!");
            }}
            className={`pixel border-4 px-3 py-2 text-xs ${voice ? "border-[var(--color-neon)] bg-[var(--color-neon)] text-black" : "border-white/40 text-white/70"}`}
          >
            🔊 {voice ? "ON" : "OFF"}
          </button>
          <div className="pixel border-4 border-[var(--color-hot)] bg-black px-4 py-2 text-3xl text-[var(--color-neon)]">
            LAP {label}
            {/^\d+$/.test(label) && <span className="text-white/50">/90</span>}
          </div>
        </div>
      </header>

      <div className="flex min-h-0 flex-1">
        {/* Track */}
        <section className="relative flex min-w-0 flex-1 flex-col bg-[var(--color-asphalt)]">
          <div className="absolute inset-y-0 right-0 w-4 chequer opacity-80" aria-hidden />
          <div className="grid min-h-0 flex-1" style={{ gridTemplateRows: `repeat(${Math.max(grid.length, 6)}, minmax(0, 1fr))` }}>
            {grid.map((c, i) => (
              <Lane key={c.id} car={c} pos={i + 1} leader={leader} fx={fx[c.id]} />
            ))}
            {!grid.length && (
              <div className="row-span-6 grid place-items-center pixel text-2xl text-white/50">
                <span className="blink">WAITING FOR CARS…</span>
              </div>
            )}
          </div>
        </section>

        {/* Timing tower + QR */}
        <aside className="flex w-[30rem] shrink-0 flex-col border-l-4 border-white bg-black">
          <div className="pixel flex items-center justify-between bg-[var(--color-hot)] px-3 py-2 text-sm">
            <span>TIMING</span>
            <span>PTS · GAP</span>
          </div>
          <div className="min-h-0 flex-1 overflow-hidden p-1">
            <TimingTower cars={cars} limit={12} big />
          </div>
          <div className="flex items-center gap-4 border-t-4 border-white p-4">
            <div className="bg-white p-2">
              {origin && <QRCodeSVG value={origin + "/"} size={150} level="M" />}
            </div>
            <div>
              <div className="pixel text-sm leading-6 text-[var(--color-neon)]">SCAN TO JOIN THE GRID</div>
              <div className="mt-2 text-2xl text-white/70">{origin.replace(/^https?:\/\//, "")}</div>
            </div>
          </div>
        </aside>
      </div>

      {/* Commentary ticker */}
      <footer className="border-t-4 border-white bg-black">
        <div className="flex items-stretch">
          <div className="pixel flex shrink-0 items-center bg-[var(--color-neon)] px-4 text-sm text-black">LIVE</div>
          <div className="min-w-0 flex-1 px-5 py-3">
            {newest ? (
              <div key={newest.id} className="slide-in flex items-baseline gap-4">
                <span className="pixel shrink-0 text-sm" style={{ color: KIND_COLOR[newest.kind] }}>
                  {KIND_LABEL[newest.kind]}
                </span>
                <span className="text-4xl leading-tight">
                  <span style={{ color: byId.get(newest.car_id)?.color }}>{byId.get(newest.car_id)?.display_name?.toUpperCase()}</span>{" "}
                  {newest.commentary}
                </span>
              </div>
            ) : (
              <div className="text-4xl text-white/50">Lights out soon. Push a commit to get the commentary going!</div>
            )}
            <div className="mt-1 truncate text-2xl text-white/45">
              {older.slice(0, 3).map((e) => (
                <span key={e.id} className="mr-8">
                  <span style={{ color: KIND_COLOR[e.kind] }}>■</span> {e.commentary}
                </span>
              ))}
            </div>
          </div>
        </div>
      </footer>
      <div className="kerb" />
    </main>
  );
}
