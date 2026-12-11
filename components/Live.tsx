"use client";

import { useEffect, useRef, useState } from "react";
import { QRCodeSVG } from "qrcode.react";
import { useRace } from "./useRace";
import { useRaceClock } from "./useLap";
import { bannerText, raceHashtag, type Race } from "@/lib/race-status";
import SponsorBoards from "./SponsorBoards";
import { clientSiteUrl } from "@/lib/site-client";
import Garage from "./Garage";
import { useMyCar } from "./myCar";
import TimingTower from "./TimingTower";
import Circuit, { type Overtake } from "./Circuit";
import { KIND_LABEL, type Kind } from "@/lib/race-types";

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

export default function Live({ race: initialRace, serverNow }: { race: Race; serverNow?: number }) {
  const { race, cars, events, latest, boost } = useRace(initialRace, { eventLimit: 12 });
  const myId = useMyCar(race.id);
  const base = `/r/${race.slug}`;
  const [garage, setGarage] = useState(false);
  const myCar = cars.find((c) => c.id === myId);
  const [voice, setVoice] = useState(false);
  const voiceRef = useRef(voice);
  voiceRef.current = voice;
  const [banner, setBanner] = useState<{ text: string; key: number } | null>(null);
  const lastSpoken = useRef(0);
  const { status, label, total, countdown } = useRaceClock(race, serverNow);
  const [origin, setOrigin] = useState("");
  useEffect(() => setOrigin(clientSiteUrl()), []);

  useEffect(() => {
    if (latest?.commentary && voiceRef.current) speak(latest.commentary);
  }, [latest]);

  // Auto-scroll the tower on the projector when the field doesn't fit (pauses on hover).
  const towerBox = useRef<HTMLDivElement>(null);
  const hover = useRef(false);
  useEffect(() => {
    let dir = 1;
    let pauseUntil = performance.now() + 4000;
    const t = setInterval(() => {
      const el = towerBox.current;
      if (!el || hover.current || el.scrollHeight <= el.clientHeight + 4) return;
      const now = performance.now();
      if (now < pauseUntil) return;
      el.scrollTop += dir * 1;
      if (dir > 0 && el.scrollTop + el.clientHeight >= el.scrollHeight - 1) {
        dir = -1;
        pauseUntil = now + 3000;
      } else if (dir < 0 && el.scrollTop <= 0) {
        dir = 1;
        pauseUntil = now + 5000;
      }
      if (dir < 0) el.scrollTop -= 3; // rewind faster
    }, 40);
    return () => clearInterval(t);
  }, []);

  useEffect(() => {
    if (!banner) return;
    const t = setTimeout(() => setBanner(null), 3500);
    return () => clearTimeout(t);
  }, [banner]);

  const byId = new Map(cars.map((c) => [c.id, c]));
  const byIdRef = useRef(byId);
  byIdRef.current = byId;
  const [newest, ...older] = events;

  function onOvertake(o: Overtake) {
    const a = byIdRef.current.get(o.passer)?.display_name?.toUpperCase();
    const b = byIdRef.current.get(o.passed)?.display_name?.toUpperCase();
    if (!a || !b) return;
    setBanner({ text: `${a} PASSES ${b} FOR P${o.pos}`, key: o.key });
    if (voiceRef.current && Date.now() - lastSpoken.current > 4000) {
      lastSpoken.current = Date.now();
      speak(`And ${a.toLowerCase()} goes past ${b.toLowerCase()} for P${o.pos}!`);
    }
  }

  return (
    <main className="flex h-screen flex-col overflow-hidden">
      {garage && myCar && <Garage car={myCar} raceSlug={race.slug} onClose={() => setGarage(false)} />}
      <div className="kerb" />
      {/* Top bar */}
      <header className="flex items-center justify-between gap-6 border-b-4 border-white bg-black px-6 py-3">
        <div className="flex items-center gap-5">
          <div className="chequer h-10 w-16" />
          <h1 className="pixel glow-neon text-4xl">PIT WALL</h1>
          <span className="max-w-[28rem] truncate text-3xl text-[var(--color-cyan)]">{race.name}</span>
        </div>
        <div className="flex items-center gap-6">
          {myCar ? (
            <button onClick={() => setGarage(true)} className="pixel border-4 border-white/40 px-3 py-2 text-xs text-white/70 hover:border-white hover:text-white">
              🔧 GARAGE
            </button>
          ) : (
            <a href={base} className="pixel border-4 border-white/40 px-3 py-2 text-xs text-white/70 hover:border-white hover:text-white">
              🔧 GARAGE
            </a>
          )}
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
          {status === "scheduled" ? (
            <div className="pixel border-4 border-[var(--color-hot)] bg-black px-4 py-2 text-2xl text-[var(--color-neon)]">
              LIGHTS OUT <span className="text-white">{countdown || "--"}</span>
            </div>
          ) : status === "finished" ? (
            <a href={`${base}/results`} className="pixel chequer border-4 border-white px-4 py-2 text-2xl text-black">
              <span className="bg-white px-2">🏁 RESULTS ►</span>
            </a>
          ) : (
            <div className="pixel border-4 border-[var(--color-hot)] bg-black px-4 py-2 text-3xl text-[var(--color-neon)]">
              LAP {label}
              <span className="text-white/50">/{total}</span>
            </div>
          )}
        </div>
      </header>

      <div className="flex min-h-0 flex-1">
        {/* Track */}
        <section className="relative flex min-w-0 flex-1 flex-col overflow-hidden bg-[#071a0e]">
          <SponsorBoards race={race} />
          {/* Track area: its own clipped box between the two board strips; the circuit is sized to fit both width and height. */}
          <div className="relative z-10 flex min-h-0 flex-1 items-center justify-center overflow-hidden p-3">
            <Circuit
              cars={cars}
              latest={latest}
              boost={boost}
              tilt
              onOvertake={onOvertake}
              className="aspect-[16/9] h-full max-h-full max-w-full"
              gantry={bannerText(race)}
              scene={{ hashtag: raceHashtag(race), boards: race.sponsors.map((s) => s.name) }}
            />
            {!cars.length && (
              <div className="pixel absolute inset-0 grid place-items-center text-2xl text-white/70">
                <span className="blink">WAITING FOR CARS…</span>
              </div>
            )}
            {banner && (
              <div key={banner.key} className="count-pop pixel pointer-events-none absolute left-1/2 top-6 z-10 -translate-x-1/2 whitespace-nowrap border-4 border-white bg-[var(--color-hot)] px-5 py-3 text-xl text-white shadow-[6px_6px_0_#000]">
                <span className="text-[var(--color-neon)]">OVERTAKE!</span> {banner.text}
              </div>
            )}
          </div>
          <SponsorBoards race={race} reverse />
        </section>

        {/* Timing tower + QR */}
        <aside className="flex w-[30rem] shrink-0 flex-col border-l-4 border-white bg-black">
          <div className="pixel flex items-center justify-between bg-[var(--color-hot)] px-3 py-2 text-sm">
            <span>TIMING</span>
            <span>PTS · GAP</span>
          </div>
          <div
            ref={towerBox}
            onMouseEnter={() => (hover.current = true)}
            onMouseLeave={() => (hover.current = false)}
            className="scroll-retro relative min-h-0 flex-1 overflow-y-auto p-1"
          >
            <TimingTower cars={cars} limit={500} big={cars.length <= 6} />
          </div>
          <div className="flex items-center gap-4 border-t-4 border-white p-4">
            <div className="bg-white p-2">
              {origin && <QRCodeSVG value={origin + base} size={150} level="M" />}
            </div>
            <div>
              <div className="pixel text-sm leading-6 text-[var(--color-neon)]">SCAN TO JOIN THE GRID</div>
              <div className="mt-2 text-2xl text-white/70">{(origin + base).replace(/^https?:\/\//, "")}</div>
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
