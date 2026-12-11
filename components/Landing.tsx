"use client";

import Circuit from "./Circuit";
import CreateRace from "./CreateRace";
import HowItWorks from "./HowItWorks";
import type { Car } from "@/lib/race-types";

export default function Landing({ showcase }: { showcase: Car[] }) {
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
          <p className="mx-auto mt-5 max-w-md text-2xl text-white/80">
            Turn your hackathon into a live race. Everyone pastes their GitHub repo, every commit moves their car, and an AI
            commentator calls it on the big screen.
          </p>
          <div className="mx-auto mt-6 border-4 border-white bg-black shadow-[6px_6px_0_#000]">
            <Circuit cars={showcase} latest={null} scene={{ hashtag: "#SUPABASEBUILDERDAY", boards: ["SUPABASE", "DEVIN"] }} />
          </div>
        </header>

        <section id="start" className="mt-10 scroll-mt-6">
          <h2 className="pixel mb-3 text-sm text-white">START A RACE</h2>
          <CreateRace />
        </section>

        <HowItWorks />

        <a
          href="/r/london/results"
          className="pixel mt-8 flex items-center justify-center gap-3 border-4 border-white bg-[var(--color-cyan)] px-3 py-4 text-xs text-black shadow-[6px_6px_0_#000] hover:bg-white sm:text-sm"
        >
          🏁 WATCH THE LONDON RACE ►
        </a>
        <p className="mt-2 text-center text-xl text-white/50">Supabase Builder Day London: the first ever PIT WALL race</p>

        <footer className="mt-10 text-center text-xl text-white/35">#SupabaseBuilderDay · Supabase · Devin</footer>
      </div>
      <div className="kerb" />
    </main>
  );
}
