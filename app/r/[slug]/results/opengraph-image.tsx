import { bannerText } from "@/lib/race-status";
import { ImageResponse } from "next/og";
import { getResults } from "@/lib/results";
import { totalPoints } from "@/lib/race-types";

export const alt = "PIT WALL race results";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

async function loadPixelFont(): Promise<ArrayBuffer | null> {
  try {
    const css = await (
      await fetch("https://fonts.googleapis.com/css2?family=Press+Start+2P", {
        headers: { "User-Agent": "Mozilla/5.0 (Windows NT 6.1) AppleWebKit/534.30 (KHTML, like Gecko)" },
      })
    ).text();
    const url = css.match(/src: url\((.+?)\) format\('(opentype|truetype)'\)/)?.[1];
    return url ? await (await fetch(url)).arrayBuffer() : null;
  } catch {
    return null;
  }
}

export default async function Image({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const [r, font] = await Promise.all([getResults(slug), loadPixelFont()]);
  const name = (r ? bannerText(r.race) : "PIT WALL RACE").slice(0, 40);
  const winner = r?.cars[0];
  const pts = winner ? totalPoints(winner) : 0;

  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", background: "#0b0b0d", fontFamily: font ? "PressStart" : "monospace" }}>
        <div style={{ display: "flex", height: 24 }}>
          {Array.from({ length: 22 }).map((_, i) => (
            <div key={i} style={{ flex: 1, background: i % 2 ? "#f2f2f2" : "#e10600" }} />
          ))}
        </div>
        <div style={{ flex: 1, display: "flex", flexDirection: "column", justifyContent: "center", padding: "0 70px" }}>
          <div style={{ display: "flex", fontSize: 40, color: "#ffe600", textShadow: "5px 5px 0 #b30000" }}>PIT WALL</div>
          <div style={{ display: "flex", marginTop: 26, fontSize: 30, color: "#00e5ff", lineHeight: 1.4 }}>{name}</div>
          <div style={{ display: "flex", alignItems: "center", marginTop: 50, gap: 36 }}>
            {winner?.avatar_url ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={winner.avatar_url} width={170} height={170} style={{ border: "8px solid #ffe600" }} alt="" />
            ) : (
              <div style={{ width: 170, height: 170, background: winner?.color ?? "#333", border: "8px solid #ffe600" }} />
            )}
            <div style={{ display: "flex", flexDirection: "column" }}>
              <div style={{ display: "flex", fontSize: 26, color: "#ff2a2a" }}>🏆 WINNER</div>
              <div style={{ display: "flex", marginTop: 18, fontSize: 52, color: "#ffffff" }}>
                {(winner?.display_name ?? "TBD").toUpperCase().slice(0, 16)}
              </div>
              <div style={{ display: "flex", marginTop: 18, fontSize: 24, color: "#ffe600" }}>
                {winner ? `${Number.isInteger(pts) ? pts : pts.toFixed(1)} PTS · ${r?.stats.commits ?? 0} COMMITS RACED` : "NO CARS"}
              </div>
            </div>
          </div>
        </div>
        <div style={{ display: "flex", height: 40, background: "#f2f2f2" }}>
          {Array.from({ length: 60 }).map((_, i) => (
            <div key={i} style={{ display: "flex", flexDirection: "column", flex: 1 }}>
              <div style={{ flex: 1, background: i % 2 ? "#000" : "#f2f2f2" }} />
              <div style={{ flex: 1, background: i % 2 ? "#f2f2f2" : "#000" }} />
            </div>
          ))}
        </div>
      </div>
    ),
    { ...size, fonts: font ? [{ name: "PressStart", data: font, style: "normal", weight: 400 }] : [] },
  );
}
