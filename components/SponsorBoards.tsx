"use client";

import type { Race } from "@/lib/race-status";

// Race palette (same family as the car colours).
const BOARD_COLORS = [
  { bg: "#e10600", fg: "#ffe600" },
  { bg: "#00e5ff", fg: "#000000" },
  { bg: "#ffe600", fg: "#000000" },
  { bg: "#39ff14", fg: "#000000" },
  { bg: "#ff00d4", fg: "#ffffff" },
  { bg: "#7c4dff", fg: "#ffffff" },
];

/** F1-style trackside advertising barrier that gently scrolls. */
export default function SponsorBoards({ race, reverse = false, hype = 0 }: { race: Pick<Race, "sponsors">; reverse?: boolean; hype?: number }) {
  const list = race.sponsors.length ? race.sponsors : [{ name: "PIT WALL", logo_url: null }, { name: "#PITWALL", logo_url: null }];
  // Repeat enough boards to overfill a wide projector, then duplicate the run for a seamless loop.
  const run = Array.from({ length: Math.max(8, list.length * 2) }, (_, i) => ({ ...list[i % list.length], i }));
  return (
    <div className="relative z-0 h-[36px] shrink-0 overflow-hidden border-y-2 border-black bg-black">
      <div className={`flex w-max ${reverse ? "boards-scroll-rev" : "boards-scroll"}`}>
        {[0, 1].map((copy) => (
          <div key={copy} className="flex" aria-hidden={copy === 1}>
            {run.map((s) => {
              const c = BOARD_COLORS[(s.i + (reverse ? 3 : 0)) % BOARD_COLORS.length];
              return (
                <div
                  key={s.i}
                  className="flex h-[32px] w-56 shrink-0 items-center justify-center border-r-4 border-black px-3"
                  style={{ background: s.logo_url ? "#ffffff" : c.bg }}
                >
                  {s.logo_url ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={s.logo_url} alt={s.name} className="max-h-[26px] max-w-full object-contain" />
                  ) : (
                    <span className="pixel truncate text-[14px] leading-none" style={{ color: c.fg }}>
                      {s.name.toUpperCase()}
                    </span>
                  )}
                </div>
              );
            })}
          </div>
        ))}
      </div>
      {/* Crowd camera bulbs along the barrier: flash on big moments (restarts on each hype bump). */}
      {hype > 0 && (
        <div key={hype} className="bulbs-flash pointer-events-none absolute inset-0 flex items-center justify-around">
          {Array.from({ length: 28 }, (_, i) => (
            <span key={i} className="block h-[6px] w-[6px] bg-white" style={{ animationDelay: `${(i % 5) * 70}ms`, marginTop: i % 2 ? -22 : 22 }} />
          ))}
        </div>
      )}
    </div>
  );
}
