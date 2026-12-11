import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import Link from "next/link";
import { getResults } from "@/lib/results";
import { bannerText, raceStatus } from "@/lib/race-status";
import { siteUrl } from "@/lib/site";
import { fanPoints, totalPoints, KIND_LABEL, type Car } from "@/lib/race-types";
import TimingTower from "@/components/TimingTower";
import ShareButtons from "@/components/ShareButtons";

type Params = Promise<{ slug: string }>;

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const r = await getResults((await params).slug);
  if (!r) return {};
  const winner = r.cars[0]?.display_name;
  const title = `${r.race.name} — Results · PIT WALL`;
  const description = winner ? `${winner} wins ${r.race.name}! ${r.stats.commits} commits raced on PIT WALL.` : `Results for ${r.race.name} on PIT WALL.`;
  return { title, description, openGraph: { title, description }, twitter: { card: "summary_large_image", title, description } };
}

function Avatar({ car, size }: { car: Car; size: number }) {
  return car.avatar_url ? (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={car.avatar_url} alt="" width={size} height={size} className="mx-auto border-4 border-white [image-rendering:pixelated]" />
  ) : (
    <div className="mx-auto border-4 border-white" style={{ width: size, height: size, background: car.color }} />
  );
}

export default async function ResultsPage({ params }: { params: Params }) {
  await connection();
  const { slug } = await params;
  const r = await getResults(slug);
  if (!r) notFound();
  const { race, cars, moments, stats } = r;
  const status = raceStatus(race);
  const [p1, p2, p3] = cars;
  const podium = [
    { car: p2, place: 2, h: "h-24", color: "#c0c0c0" },
    { car: p1, place: 1, h: "h-36", color: "#ffe600" },
    { car: p3, place: 3, h: "h-16", color: "#cd7f32" },
  ];
  const site = await siteUrl();
  const shareText =
    race.slug === "london"
      ? `🏁 ${p1?.display_name} wins ${race.name} on PIT WALL, where your code is the car! #SupabaseBuilderDay`
      : `🏁 ${p1?.display_name} wins ${race.name} on PIT WALL, where your code is the car! #PitWall`;
  const fmt = (n: number) => (Number.isInteger(n) ? String(n) : n.toFixed(1));

  return (
    <main className="flex flex-1 flex-col">
      <div className="kerb" />
      <div className="mx-auto w-full max-w-2xl flex-1 px-4 pb-12 pt-8">
        <div className="flex items-center justify-between">
          <Link href="/" className="pixel text-[10px] text-white/60 hover:text-white">◄ PIT WALL</Link>
          <span className="pixel text-[10px] text-white/60">{status === "finished" ? "FINAL RESULT" : "PROVISIONAL"}</span>
        </div>

        <div className="chequer mx-auto mt-6 h-6 w-48" />
        <h1 className="pixel glow-neon mt-5 text-center text-3xl leading-tight sm:text-5xl">CHEQUERED FLAG</h1>
        <div className="mx-auto mt-4 w-fit max-w-full border-4 border-white bg-[var(--color-hot)] px-4 py-2 text-center shadow-[6px_6px_0_#000]">
          <p className="pixel text-xs leading-relaxed text-white sm:text-sm">{bannerText(race)}</p>
        </div>
        {bannerText(race) !== race.name.toUpperCase() && <p className="mt-3 text-center text-2xl text-[var(--color-cyan)]">{race.name}</p>}

        {cars.length === 0 ? (
          <p className="mt-10 text-center text-2xl text-white/60">No cars took part in this race.</p>
        ) : (
          <>
            {/* Podium */}
            <section className="mt-10 grid grid-cols-3 items-end gap-2">
              {podium.map(({ car, place, h, color }) =>
                car ? (
                  <div key={place} className="text-center">
                    {place === 1 && <div className="text-3xl">🏆</div>}
                    <Avatar car={car} size={place === 1 ? 88 : 64} />
                    <div className="pixel mt-2 truncate text-[10px] uppercase sm:text-xs">{car.display_name}</div>
                    <div className="text-2xl text-[var(--color-neon)]">{fmt(totalPoints(car))} PTS</div>
                    <div className={`pixel mt-2 grid ${h} place-items-center border-4 border-white text-3xl text-black`} style={{ background: color }}>
                      {place}
                    </div>
                  </div>
                ) : (
                  <div key={place} />
                ),
              )}
            </section>

            <section className="mt-8">
              <ShareButtons text={shareText} url={`${site}/r/${race.slug}/results`} />
            </section>

            {/* Stats */}
            <section className="mt-10 grid grid-cols-2 gap-2 text-center sm:grid-cols-4">
              <Stat label="COMMITS RACED" value={String(stats.commits)} />
              <Stat label="MOST DRS" value={stats.mostDrs ? `${stats.mostDrs.car.display_name} ×${stats.mostDrs.n}` : "—"} />
              <Stat label="MOST PIT STOPS" value={stats.mostPits ? `${stats.mostPits.car.display_name} ×${stats.mostPits.n}` : "—"} />
              <Stat label="BIGGEST SPIN" value={stats.biggestSpin ? `${stats.biggestSpin.car.display_name} ×${stats.biggestSpin.n}` : "CLEAN RACE"} />
            </section>

            {/* Moments */}
            {moments.length > 0 && (
              <section className="mt-10">
                <h2 className="pixel text-xs">TOP MOMENTS</h2>
                <ol className="mt-3 space-y-2">
                  {moments.map((m) => (
                    <li key={m.id} className="border-l-4 bg-[var(--color-tarmac)] p-3" style={{ borderColor: m.car.color }}>
                      <div className="pixel text-[9px] text-white/60">
                        {KIND_LABEL[m.kind]} {m.points > 0 ? "+" : ""}
                        {m.points} · <span style={{ color: m.car.color }}>{m.car.display_name.toUpperCase()}</span>
                      </div>
                      <p className="mt-1 text-2xl leading-tight">“{m.commentary}”</p>
                    </li>
                  ))}
                </ol>
              </section>
            )}

            {/* Final tower */}
            <section className="mt-10">
              <h2 className="pixel text-xs">FINAL CLASSIFICATION</h2>
              <div className="scroll-retro mt-3 max-h-[32rem] overflow-y-auto border-4 border-white bg-black p-1">
                <TimingTower cars={cars} limit={500} />
              </div>
              {cars.some((c) => fanPoints(c) > 0) && <p className="mt-2 text-lg text-white/50">Totals include fan boost points (max 10% of code points).</p>}
            </section>
          </>
        )}

        {race.sponsors.length > 0 && (
          <section className="mt-10 text-center">
            <h2 className="pixel text-[10px] text-white/60">RACE PARTNERS</h2>
            <div className="mt-3 flex flex-wrap justify-center gap-2">
              {race.sponsors.map((s, i) => (
                <div key={i} className="flex h-12 min-w-24 items-center justify-center border-4 border-white bg-white px-3" title={s.name}>
                  {s.logo_url ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={s.logo_url} alt={s.name} className="max-h-8 max-w-28 object-contain" />
                  ) : (
                    <span className="pixel text-[10px] text-black">{s.name.toUpperCase()}</span>
                  )}
                </div>
              ))}
            </div>
          </section>
        )}

        <section className="mt-12 border-4 border-white bg-black p-5 text-center">
          <p className="pixel text-xs text-[var(--color-neon)]">YOUR TURN</p>
          <p className="mt-2 text-2xl text-white/80">Run your own hackathon race in 10 seconds.</p>
          <Link href="/#start" className="btn-arcade mt-4 inline-block px-5 py-3 text-xs">START A RACE ►</Link>
        </section>
      </div>
      <div className="kerb" />
    </main>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="border-4 border-white bg-black p-2">
      <div className="text-lg leading-5 text-white/50">{label}</div>
      <div className="pixel mt-1 truncate text-[10px] text-[var(--color-neon)] sm:text-xs">{value}</div>
    </div>
  );
}
