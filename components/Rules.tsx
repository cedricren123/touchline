import { DECOR, LIVERIES } from "@/lib/shop";

const SCORING = [
  { kind: "DRS", pts: "+10", color: "var(--color-lime)", what: "New feature: “add”, “feat”, “implement”, “create”, or mostly new lines" },
  { kind: "NEW TYRES", pts: "+5", color: "var(--color-cyan)", what: "Refactor, rename, style, or config-only changes" },
  { kind: "LAP", pts: "+4", color: "#ffffff", what: "Any other commit: steady progress" },
  { kind: "PIT STOP", pts: "+3", color: "#ff8c00", what: "fix / bug / hotfix" },
  { kind: "TRACK LIMITS", pts: "+2", color: "var(--color-neon)", what: "wip / temp / hack / todo" },
  { kind: "SPIN", pts: "−5", color: "var(--color-hot)", what: "revert" },
];

export default function Rules({ minutes = 90 }: { minutes?: number }) {
  const cheapest = Math.min(...[...LIVERIES, ...DECOR].filter((i) => i.price > 0).map((i) => i.price));
  return (
    <section id="rules" className="mt-12 scroll-mt-6">
      <div className="mb-3 flex items-center gap-3">
        <h2 className="pixel text-xs text-white sm:text-sm">HOW TO RACE</h2>
        <div className="chequer h-3 flex-1" />
      </div>

      <ol className="space-y-3 text-2xl leading-tight">
        <Step n={1} title="JOIN THE GRID">
          Paste your public GitHub repo above. Your repo becomes a car in this race.
        </Step>
        <Step n={2} title="PUSH CODE">
          Every commit made after lights out (and before the flag) moves your car. The race checks GitHub every 30 seconds.
        </Step>
        <Step n={3} title="OVERTAKE">
          More points means more pace. Pass cars on track, climb the timing tower and hear the commentators call your name.
        </Step>
        <Step n={4} title="CHEQUERED FLAG">
          The race runs {minutes} laps (one per minute). Most points at the chequered flag wins.
        </Step>
      </ol>

      <h3 className="pixel mt-7 text-[10px] text-white/80 sm:text-xs">SCORING</h3>
      <div className="mt-2 border-4 border-white bg-black">
        {SCORING.map((s) => (
          <div key={s.kind} className="border-b-2 border-white/10 px-3 py-2 last:border-0">
            <div className="flex items-center justify-between">
              <span className="pixel text-[10px] sm:text-xs" style={{ color: s.color }}>
                {s.kind}
              </span>
              <span className="pixel text-xs sm:text-sm" style={{ color: s.color }}>
                {s.pts}
              </span>
            </div>
            <div className="mt-1 text-xl leading-5 text-white/70">{s.what}</div>
          </div>
        ))}
      </div>

      <h3 className="pixel mt-7 text-[10px] text-white/80 sm:text-xs">COINS & GARAGE</h3>
      <p className="mt-2 text-2xl leading-tight text-white/80">
        You start with <span className="text-[var(--color-neon)]">🪙 20</span> and earn{" "}
        <span className="text-[var(--color-neon)]">1 coin per point</span> (spins don&apos;t cost coins). Open the{" "}
        <span className="text-[var(--color-cyan)]">GARAGE</span> to repaint for free, and unlock liveries (stripes, flames, chrome,
        rainbow, 24K gold) and decorations (spoilers, underglow, fire exhaust, a rubber duck, a crown…). Unlocks start at 🪙{" "}
        {cheapest}.
      </p>

      <h3 className="pixel mt-7 text-[10px] text-white/80 sm:text-xs">PRO TIPS</h3>
      <ul className="mt-2 space-y-1 text-2xl leading-tight text-white/80">
        <li>► Commit little and often: every commit is a chance to score.</li>
        <li>► Clear messages score better: “feat: add leaderboard” opens DRS.</li>
        <li>► Avoid reverts. A spin costs you 5 points.</li>
        <li>► Only commits on your default branch count, so push to main.</li>
      </ul>
    </section>
  );
}

function Step({ n, title, children }: { n: number; title: string; children: React.ReactNode }) {
  return (
    <li className="flex gap-3">
      <span className="pixel grid h-8 w-8 shrink-0 place-items-center bg-[var(--color-hot)] text-xs">{n}</span>
      <div>
        <div className="pixel text-[10px] text-[var(--color-neon)] sm:text-xs">{title}</div>
        <div className="text-white/80">{children}</div>
      </div>
    </li>
  );
}
