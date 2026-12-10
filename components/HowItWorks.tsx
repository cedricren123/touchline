const LEGEND = [
  { icon: "🟢", label: "DRS", pts: "+10", color: "var(--color-lime)", what: "feature" },
  { icon: "🔵", label: "TYRES", pts: "+5", color: "var(--color-cyan)", what: "refactor" },
  { icon: "⚪", label: "LAP", pts: "+4", color: "#fff", what: "commit" },
  { icon: "🔧", label: "PIT", pts: "+3", color: "#ff8c00", what: "fix" },
  { icon: "🟨", label: "LIMITS", pts: "+2", color: "var(--color-neon)", what: "wip" },
  { icon: "🌀", label: "SPIN", pts: "−5", color: "var(--color-hot)", what: "revert" },
];

export default function HowItWorks() {
  return (
    <section className="mt-8 border-4 border-white bg-black p-4">
      <h2 className="pixel text-xs text-[var(--color-neon)] sm:text-sm">HOW IT WORKS</h2>
      <ol className="mt-3 space-y-2 text-2xl leading-tight text-white/85">
        <li><span className="pixel mr-2 text-xs text-[var(--color-hot)]">1</span>Paste your public GitHub repo. It becomes a car in tonight&apos;s live race.</li>
        <li><span className="pixel mr-2 text-xs text-[var(--color-hot)]">2</span>Every commit you push moves your car: features = DRS +10, fixes = pit stop +3, reverts = spin −5.</li>
        <li><span className="pixel mr-2 text-xs text-[var(--color-hot)]">3</span>AI commentary calls the race live, and friends can ⚡ FAN BOOST you.</li>
      </ol>
      <div className="mt-4 grid grid-cols-3 gap-1.5 sm:grid-cols-6">
        {LEGEND.map((l) => (
          <div key={l.label} className="border-2 border-white/20 bg-[var(--color-tarmac)] px-1 py-1.5 text-center">
            <div className="text-xl leading-none">{l.icon}</div>
            <div className="pixel mt-1 text-[8px]" style={{ color: l.color }}>{l.label}</div>
            <div className="pixel text-[10px]" style={{ color: l.color }}>{l.pts}</div>
            <div className="text-lg leading-4 text-white/50">{l.what}</div>
          </div>
        ))}
      </div>
    </section>
  );
}
