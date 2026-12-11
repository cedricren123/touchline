"use client";

import { useRace } from "./useRace";
import { useRaceClock } from "./useLap";
import { useBoost } from "./useBoost";
import JoinPanel from "./JoinPanel";
import TimingTower from "./TimingTower";
import Circuit from "./Circuit";
import Rules from "./Rules";
import HowItWorks from "./HowItWorks";
import { useMyCar } from "./myCar";
import { useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import { raceHashtag, type Race } from "@/lib/race-status";

export default function RaceHome({ race: initialRace, serverNow }: { race: Race; serverNow?: number }) {
  const { race, cars, events, latest, boost: fanBoost } = useRace(initialRace);
  const { status, label, total, countdown } = useRaceClock(race, serverNow);
  const myId = useMyCar(race.id);
  const router = useRouter();
  const base = `/r/${race.slug}`;

  // After the chequered flag, this page becomes the results page.
  useEffect(() => {
    if (status === "finished") router.replace(`${base}/results`);
  }, [status, base, router]);
  const { boost, pops, cooling } = useBoost();
  const towerRef = useRef<HTMLDivElement>(null);
  const myPos = myId ? cars.findIndex((c) => c.id === myId) : -1;

  function jumpToMe() {
    const box = towerRef.current;
    const row = box?.querySelector<HTMLElement>(`[data-car="${myId}"]`);
    if (box && row) box.scrollTo({ top: row.offsetTop - box.clientHeight / 2 + row.clientHeight / 2, behavior: "smooth" });
  }

  return (
    <main className="flex flex-1 flex-col">
      <div className="kerb" />
      <div className="mx-auto flex w-full max-w-xl flex-1 flex-col px-4 pb-10 pt-8 sm:pt-14">
        <header className="relative text-center">
          <div className="-mt-4 mb-5 flex justify-end gap-2 sm:-mt-8">
            <a href={`${base}/live`} className="pixel flex items-center gap-1.5 border-4 border-white bg-[var(--color-cyan)] px-2 py-1.5 text-[9px] text-black hover:bg-white sm:text-[10px]">
              <span className="blink inline-block h-2 w-2 bg-[var(--color-hot)]" />
              📺 BIG SCREEN
            </a>
            <a href="#rules" className="pixel border-4 border-white bg-black px-2 py-1.5 text-[9px] hover:bg-white hover:text-black sm:text-[10px]">
              ? RULES
            </a>
          </div>
          <div className="chequer mx-auto mb-6 h-6 w-40" />
          <h1 className="pixel glow-neon text-5xl leading-none sm:text-7xl">
            PIT
            <br />
            WALL
          </h1>
          <p className="pixel mt-5 text-xs text-[var(--color-hot)] sm:text-sm">YOUR CODE IS RACING</p>
          <p className="mt-3 text-3xl text-[var(--color-cyan)]">{race.name}</p>
          {status === "scheduled" ? (
            <div className="pixel mx-auto mt-4 inline-block border-4 border-[var(--color-hot)] bg-black px-4 py-2 text-sm text-[var(--color-neon)] sm:text-xl">
              LIGHTS OUT IN <span className="text-white">{countdown || "--"}</span>
            </div>
          ) : (
            <div className="pixel mx-auto mt-4 inline-block border-4 border-[var(--color-hot)] bg-black px-4 py-2 text-lg text-[var(--color-neon)] sm:text-2xl">
              LAP {label}
              {/^\d+$/.test(label) && <span className="text-white/50">/{total}</span>}
            </div>
          )}
          <div className="mx-auto mt-6 border-4 border-white bg-black shadow-[6px_6px_0_#000]">
            <Circuit cars={cars} latest={latest} boost={fanBoost} scene={{ hashtag: raceHashtag(race), boards: race.sponsors.map((s) => s.name) }} />
          </div>
          <p className="mx-auto mt-5 max-w-md text-2xl text-white/75">
            Every commit you push during the race moves your car. Features open DRS. Fixes are pit stops. Reverts spin you out.
          </p>
        </header>

        <div className="mt-8">
          <JoinPanel race={race} cars={cars} events={events} onBoost={boost} pops={pops} cooling={cooling} />
        </div>

        <HowItWorks />

        <section className="mt-10">
          <div className="mb-2 flex items-center justify-between">
            <h2 className="pixel text-xs text-white sm:text-sm">LIVE TIMING</h2>
            <span className="flex items-center gap-2 text-xl text-[var(--color-hot)]">
              <span className="blink inline-block h-3 w-3 bg-[var(--color-hot)]" /> LIVE · {cars.length} CARS
            </span>
          </div>
          <div ref={towerRef} className="scroll-retro relative max-h-[26rem] overflow-y-auto border-4 border-white bg-black p-1">
            <TimingTower cars={cars} limit={500} highlight={myId} onBoost={boost} pops={pops} />
          </div>
          {myPos > 7 && (
            <button onClick={jumpToMe} className="pixel mt-2 w-full border-4 border-[var(--color-neon)] py-2 text-[10px] text-[var(--color-neon)] hover:bg-[var(--color-neon)] hover:text-black">
              ▼ JUMP TO MY CAR · P{myPos + 1}
            </button>
          )}
          <a
            href={`${base}/live`}
            className="pixel mt-5 flex items-center justify-center gap-3 border-4 border-white bg-[var(--color-cyan)] px-3 py-4 text-xs text-black shadow-[6px_6px_0_#000] transition hover:bg-white active:translate-x-1 active:translate-y-1 active:shadow-[2px_2px_0_#000] sm:text-base"
          >
            <span className="blink inline-block h-3 w-3 bg-[var(--color-hot)]" />
            📺 WATCH THE BIG SCREEN ►
          </a>
        </section>

        <Rules minutes={total} />

        <footer className="mt-10 text-center text-xl text-white/35">
          <a href="/" className="underline">Start your own race</a> · Supabase · Devin
        </footer>
      </div>
      <div className="kerb" />
    </main>
  );
}
