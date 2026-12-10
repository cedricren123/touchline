import { ImageResponse } from "next/og";

export const alt = "PIT WALL — your code is racing";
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

const Px = ({ x, y, w, h, c }: { x: number; y: number; w: number; h: number; c: string }) => (
  <div style={{ position: "absolute", left: x * 10, top: y * 10, width: w * 10, height: h * 10, background: c }} />
);

function Car({ color }: { color: string }) {
  return (
    <div style={{ position: "relative", width: 320, height: 160, display: "flex" }}>
      <Px x={0} y={3} w={2} h={7} c="#222" />
      <Px x={0} y={3} w={6} h={2} c={color} />
      <Px x={2} y={8} w={25} h={4} c={color} />
      <Px x={6} y={7} w={16} h={1} c={color} />
      <Px x={27} y={9} w={4} h={3} c={color} />
      <Px x={19} y={8} w={4} h={3} c="#fff" />
      <Px x={12} y={5} w={7} h={2} c="#111" />
      <Px x={14} y={3} w={4} h={3} c="#ffe600" />
      <Px x={16} y={4} w={2} h={1} c="#00e5ff" />
      <Px x={27} y={12} w={5} h={1} c="#222" />
      <Px x={4} y={10} w={6} h={6} c="#0a0a0a" />
      <Px x={6} y={12} w={2} h={2} c="#777" />
      <Px x={21} y={10} w={6} h={6} c="#0a0a0a" />
      <Px x={23} y={12} w={2} h={2} c="#777" />
    </div>
  );
}

function Kerb() {
  return (
    <div style={{ display: "flex", width: "100%", height: 24 }}>
      {Array.from({ length: 22 }).map((_, i) => (
        <div key={i} style={{ flex: 1, background: i % 2 ? "#f2f2f2" : "#e10600" }} />
      ))}
    </div>
  );
}

export default async function Image() {
  const font = await loadPixelFont();
  const family = font ? "PressStart" : "monospace";

  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", background: "#0b0b0d", fontFamily: family }}>
        <Kerb />
        <div style={{ flex: 1, display: "flex", alignItems: "center", padding: "0 70px", gap: 50 }}>
          <div style={{ display: "flex", flexDirection: "column", flex: 1 }}>
            <div style={{ display: "flex", fontSize: 110, color: "#ffe600", textShadow: "8px 8px 0 #b30000", lineHeight: 1.1 }}>
              PIT WALL
            </div>
            <div style={{ display: "flex", marginTop: 30, fontSize: 34, color: "#ff2a2a" }}>YOUR CODE IS RACING</div>
            <div style={{ display: "flex", marginTop: 40, fontSize: 20, color: "#00e5ff", lineHeight: 1.8, maxWidth: 620 }}>
              EVERY COMMIT MOVES YOUR CAR. LIVE AI COMMENTARY.
            </div>
          </div>
        </div>
        <div style={{ position: "absolute", right: 50, bottom: 50, display: "flex" }}>
          <Car color="#ff2a2a" />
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
