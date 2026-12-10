"use client";

import { useRace } from "./useRace";
import JoinPanel from "./JoinPanel";
import TimingTower from "./TimingTower";
import PixelCar from "./PixelCar";

export default function Home() {
  const { cars, events } = useRace();

  return (
    <main className="flex flex-1 flex-col">
      <div className="kerb" />
      <div className="mx-auto flex w-full max-w-xl flex-1 flex-col px-4 pb-10 pt-8 sm:pt-14">
        <header className="text-center">
          <div className="chequer mx-auto mb-6 h-6 w-40" />
          <h1 className="pixel glow-neon text-5xl leading-none sm:text-7xl">
            PIT
            <br />
            WALL
          </h1>
          <p className="pixel mt-5 text-xs text-[var(--color-hot)] sm:text-sm">YOUR CODE IS RACING</p>
          <div className="relative mx-auto mt-6 h-12 w-full max-w-sm overflow-hidden border-y-4 border-dashed border-white/20">
            <div className="absolute top-1 animate-[drive_6s_linear_infinite]">
              <PixelCar color="#ff2a2a" size={64} />
            </div>
          </div>
          <p className="mx-auto mt-5 max-w-md text-2xl text-white/75">
            Every commit you push tonight moves your car. Features open DRS. Fixes are pit stops. Reverts spin you out.
          </p>
        </header>

        <div className="mt-8">
          <JoinPanel cars={cars} events={events} />
        </div>

        <section className="mt-10">
          <div className="mb-2 flex items-center justify-between">
            <h2 className="pixel text-xs text-white sm:text-sm">LIVE TIMING</h2>
            <span className="flex items-center gap-2 text-xl text-[var(--color-hot)]">
              <span className="blink inline-block h-3 w-3 bg-[var(--color-hot)]" /> LIVE
            </span>
          </div>
          <div className="border-4 border-white bg-black p-1">
            <TimingTower cars={cars} limit={10} />
          </div>
          <a href="/live" className="mt-4 block text-center text-2xl text-[var(--color-cyan)] underline">
            ► WATCH THE BIG SCREEN
          </a>
        </section>

        <footer className="mt-10 text-center text-xl text-white/35">
          #SupabaseBuilderDay · Supabase Realtime · Gemini · Vercel
        </footer>
      </div>
      <div className="kerb" />
    </main>
  );
}
