// Pixel-art scenery for the circuit: static background + animated crowd, flags, lake, blimp, confetti.
import { TRACK_D } from "./trackPath";

export const W = 640;
export const H = 360;

type Pt = { x: number; y: number };
type Rect = { x: number; y: number; w: number; h: number };

const STANDS: Rect[] = [
  { x: 196, y: 2, w: 310, h: 16 }, // main grandstand (top straight)
  { x: 150, y: 340, w: 300, h: 18 }, // start/finish grandstand
  { x: 2, y: 150, w: 14, h: 150 }, // west stand
  { x: 624, y: 110, w: 14, h: 110 }, // east stand
];
const PIT: Rect = { x: 190, y: 276, w: 220, h: 20 };
const LAKE = { cx: 290, cy: 178, rx: 50, ry: 26 };
export interface SceneOpts {
  hashtag: string;
  boards: string[]; // infield sponsor boards (names), up to 3 shown
}
const BOARD_COLORS = [
  { bg: "#1c1c1c", fg: "#3ecf8e" },
  { bg: "#0b1f3a", fg: "#5ab0ff" },
  { bg: "#e10600", fg: "#ffe600" },
];
// Big infield billboard
const SIGN = { x: 184, y: 226, w: 232, h: 34 };
const CROWD_COLORS = ["#ff2a2a", "#ffe600", "#00e5ff", "#ffffff", "#ff00d4", "#39ff14", "#ff8c00", "#7c4dff"];

export interface Fan {
  x: number;
  y: number;
  c: string;
}
export interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  c: string;
  life: number;
}

function inRect(x: number, y: number, r: Rect, pad = 0) {
  return x > r.x - pad && x < r.x + r.w + pad && y > r.y - pad && y < r.y + r.h + pad;
}

function distToTrack(pts: Pt[], x: number, y: number) {
  let m = Infinity;
  for (let i = 0; i < pts.length; i += 3) {
    const dx = pts[i].x - x;
    const dy = pts[i].y - y;
    const d = dx * dx + dy * dy;
    if (d < m) m = d;
  }
  return Math.sqrt(m);
}

function seeded(seed: number) {
  return () => (seed = (seed * 16807) % 2147483647) / 2147483647;
}

function at(pts: Pt[], f: number) {
  const n = pts.length;
  const i = Math.floor((((f % 1) + 1) % 1) * n);
  const a = pts[(i - 4 + n) % n];
  const b = pts[(i + 4) % n];
  return { x: pts[i].x, y: pts[i].y, ang: Math.atan2(b.y - a.y, b.x - a.x) };
}

export function buildScenery(pts: Pt[], font: string, opts: SceneOpts = { hashtag: "#PITWALL", boards: ["PIT WALL"] }) {
  const c = document.createElement("canvas");
  c.width = W;
  c.height = H;
  const g = c.getContext("2d")!;
  g.imageSmoothingEnabled = false;
  const rnd = seeded(42);

  // Grass with mown checker
  g.fillStyle = "#0e3d1f";
  g.fillRect(0, 0, W, H);
  g.fillStyle = "#114a26";
  for (let y = 0; y < H; y += 16) for (let x = (y / 16) % 2 ? 0 : 16; x < W; x += 32) g.fillRect(x, y, 16, 16);

  // Gravel traps
  g.fillStyle = "#6b5a3a";
  for (const [x, y, r] of [
    [612, 250, 26],
    [70, 100, 22],
    [575, 50, 22],
    [40, 300, 18],
  ]) {
    g.beginPath();
    g.arc(x, y, r, 0, Math.PI * 2);
    g.fill();
  }
  // Tyre walls on the gravel
  for (const [x, y, n, vertical] of [
    [628, 228, 7, 1],
    [52, 84, 6, 1],
    [560, 30, 6, 0],
    [26, 290, 5, 1],
  ]) {
    for (let i = 0; i < n; i++) {
      const tx = vertical ? x : x + i * 5;
      const ty = vertical ? y + i * 5 : y;
      g.fillStyle = "#111";
      g.fillRect(tx, ty, 4, 4);
      g.fillStyle = i % 2 ? "#e10600" : "#f2f2f2";
      g.fillRect(tx + 1, ty + 1, 2, 2);
    }
  }

  // Lake
  g.fillStyle = "#0b3a66";
  g.beginPath();
  g.ellipse(LAKE.cx, LAKE.cy, LAKE.rx + 3, LAKE.ry + 3, 0, 0, Math.PI * 2);
  g.fill();
  g.fillStyle = "#1565c0";
  g.beginPath();
  g.ellipse(LAKE.cx, LAKE.cy, LAKE.rx, LAKE.ry, 0, 0, Math.PI * 2);
  g.fill();
  g.fillStyle = "#c2a060"; // jetty
  g.fillRect(LAKE.cx - 2, LAKE.cy + LAKE.ry - 6, 4, 12);

  // #SUPABASEBUILDERDAY billboard (lights animate in drawAmbient)
  g.fillStyle = "#000";
  g.fillRect(SIGN.x - 2, SIGN.y - 2, SIGN.w + 4, SIGN.h + 4);
  g.fillStyle = "#0f2a1d";
  g.fillRect(SIGN.x, SIGN.y, SIGN.w, SIGN.h);
  g.fillStyle = "#1c1c1c";
  g.fillRect(SIGN.x + 4, SIGN.y + 4, SIGN.w - 8, SIGN.h - 8);
  g.font = `10px ${font}`;
  const label = opts.hashtag.toUpperCase().slice(0, 22);
  const lw = g.measureText(label).width;
  const lx = SIGN.x + (SIGN.w - lw) / 2;
  g.fillStyle = "#06331f";
  g.fillText(label, lx + 1, SIGN.y + 23);
  g.fillStyle = "#3ecf8e";
  g.fillText(label, lx, SIGN.y + 22);
  // legs
  g.fillStyle = "#444";
  g.fillRect(SIGN.x + 20, SIGN.y + SIGN.h + 2, 3, 5);
  g.fillRect(SIGN.x + SIGN.w - 23, SIGN.y + SIGN.h + 2, 3, 5);

  // Sponsor boards along the inside of the top straight
  g.font = `6px ${font}`;
  g.font = `7px ${font}`;
  const names = [...opts.boards.slice(0, 2), "PIT WALL"];
  names.forEach((text, i) => {
    const b = { text: text.toUpperCase().slice(0, 12), ...BOARD_COLORS[i % BOARD_COLORS.length] };
    const x = 200 + i * 102;
    g.fillStyle = "#000";
    g.fillRect(x - 1, 61, 94, 13);
    g.fillStyle = b.bg;
    g.fillRect(x, 62, 92, 11);
    g.fillStyle = b.fg;
    const tw = g.measureText(b.text).width;
    g.fillText(b.text, x + (92 - tw) / 2, 71);
  });

  // Pit building with garages
  g.fillStyle = "#000";
  g.fillRect(PIT.x - 1, PIT.y - 1, PIT.w + 2, PIT.h + 2);
  g.fillStyle = "#5a5a66";
  g.fillRect(PIT.x, PIT.y, PIT.w, 7);
  g.font = `6px ${font}`;
  g.fillStyle = "#ffe600";
  g.fillText("PIT WALL", PIT.x + PIT.w / 2 - 24, PIT.y + 6);
  for (let i = 0; i < 11; i++) {
    const gx = PIT.x + 2 + i * 20;
    g.fillStyle = "#2a2a33";
    g.fillRect(gx, PIT.y + 8, 18, 12);
    g.fillStyle = CROWD_COLORS[i % CROWD_COLORS.length];
    g.fillRect(gx + 2, PIT.y + 10, 14, 10);
    g.fillStyle = "rgba(0,0,0,0.35)";
    for (let k = 0; k < 10; k += 2) g.fillRect(gx + 2, PIT.y + 10 + k, 14, 1);
  }

  // Grandstand seating (crowd is drawn live on top)
  for (const s of STANDS) {
    g.fillStyle = "#000";
    g.fillRect(s.x - 1, s.y - 1, s.w + 2, s.h + 2);
    g.fillStyle = "#2a2a33";
    g.fillRect(s.x, s.y, s.w, s.h);
    g.fillStyle = "#3a3a46";
    if (s.w > s.h) for (let y = s.y + 1; y < s.y + s.h; y += 4) g.fillRect(s.x, y, s.w, 1);
    else for (let x = s.x + 1; x < s.x + s.w; x += 4) g.fillRect(x, s.y, 1, s.h);
  }

  // Trees, kept off the track and buildings
  for (let i = 0; i < 260; i++) {
    const x = 6 + rnd() * (W - 12);
    const y = 6 + rnd() * (H - 12);
    if (distToTrack(pts, x, y) < 26) continue;
    if (STANDS.some((s) => inRect(x, y, s, 7)) || inRect(x, y, PIT, 8) || inRect(x, y, { x: 196, y: 56, w: 304, h: 22 }, 4)) continue;
    if (((x - LAKE.cx) / (LAKE.rx + 10)) ** 2 + ((y - LAKE.cy) / (LAKE.ry + 10)) ** 2 < 1) continue;
    if (inRect(x, y, SIGN, 8)) continue; // billboard
    const r = 3 + Math.floor(rnd() * 3);
    g.fillStyle = "rgba(0,0,0,0.35)";
    g.fillRect(Math.round(x - r + 2), Math.round(y - r + 3), r * 2, r * 2);
    g.fillStyle = "#0a2e15";
    g.fillRect(Math.round(x - r), Math.round(y - r), r * 2, r * 2);
    g.fillStyle = "#1d6b35";
    g.fillRect(Math.round(x - r + 1), Math.round(y - r + 1), r * 2 - 3, r * 2 - 3);
    g.fillStyle = "#2f8f4a";
    g.fillRect(Math.round(x - r + 1), Math.round(y - r + 1), 2, 2);
  }

  // Track: kerbs, asphalt, racing line
  const track = new Path2D(TRACK_D);
  g.lineJoin = "round";
  g.lineCap = "round";
  g.strokeStyle = "#e10600";
  g.lineWidth = 34;
  g.stroke(track);
  g.strokeStyle = "#f2f2f2";
  g.setLineDash([6, 6]);
  g.stroke(track);
  g.setLineDash([]);
  g.strokeStyle = "#34343c";
  g.lineWidth = 28;
  g.stroke(track);
  g.strokeStyle = "rgba(255,255,255,0.12)";
  g.lineWidth = 1;
  g.setLineDash([8, 10]);
  g.stroke(track);
  g.setLineDash([]);

  // Start/finish line
  const s = at(pts, 0.02);
  g.save();
  g.translate(s.x, s.y);
  g.rotate(s.ang);
  for (let i = -14; i < 14; i += 3)
    for (let j = 0; j < 2; j++) {
      g.fillStyle = ((i + 14) / 3 + j) % 2 ? "#000" : "#fff";
      g.fillRect(j * 3, i, 3, 3);
    }
  g.restore();

  // Crowd: one fan per 2x2 seat
  const fans: Fan[] = [];
  for (const st of STANDS)
    for (let y = st.y + 1; y < st.y + st.h - 1; y += 3)
      for (let x = st.x + 1; x < st.x + st.w - 1; x += 3)
        if (rnd() > 0.12) fans.push({ x, y, c: CROWD_COLORS[Math.floor(rnd() * CROWD_COLORS.length)] });

  return { bg: c, fans, start: s };
}

/** Animated layer under the cars: crowd wave, camera flashes, lake shimmer, flags. */
export function drawAmbient(
  g: CanvasRenderingContext2D,
  now: number,
  fans: Fan[],
  excite: number,
  start: { x: number; y: number; ang: number },
) {
  const t = now / 1000;
  // Mexican wave around the stands (+ everyone bouncing when excited)
  for (const f of fans) {
    const wave = Math.sin((f.x + f.y) * 0.05 - t * 3);
    const jump = wave > 0.8 || (excite > 0.2 && Math.sin(f.x * 1.3 + f.y + t * 20) > 0.3) ? 1 : 0;
    g.fillStyle = f.c;
    g.fillRect(f.x, f.y - jump, 2, 2);
    if (jump) {
      g.fillStyle = "#f5d0a9"; // raised arms
      g.fillRect(f.x, f.y - jump - 1, 2, 1);
    }
  }
  // Camera flashes — many more when something exciting happens
  const flashes = 2 + Math.floor(excite * 40);
  g.fillStyle = "#ffffff";
  for (let i = 0; i < flashes; i++) {
    const f = fans[Math.floor(Math.random() * fans.length)];
    if (f && Math.random() < 0.35) g.fillRect(f.x - 1, f.y - 1, 3, 3);
  }
  // Billboard: pulsing glow + chasing marquee bulbs
  g.globalAlpha = 0.1 + 0.08 * Math.sin(t * 3) + excite * 0.25;
  g.fillStyle = "#3ecf8e";
  g.fillRect(SIGN.x + 4, SIGN.y + 4, SIGN.w - 8, SIGN.h - 8);
  g.globalAlpha = 1;
  const step = Math.floor(t * 8);
  let k = 0;
  const bulb = (x: number, y: number) => {
    g.fillStyle = (k++ + step) % 3 === 0 ? "#ffffff" : (k + step) % 3 === 1 ? "#ffe600" : "#3ecf8e";
    g.fillRect(x, y, 2, 2);
  };
  for (let x = SIGN.x; x < SIGN.x + SIGN.w; x += 6) bulb(x, SIGN.y);
  for (let y = SIGN.y + 6; y < SIGN.y + SIGN.h; y += 6) bulb(SIGN.x + SIGN.w - 2, y);
  for (let x = SIGN.x + SIGN.w - 2; x > SIGN.x; x -= 6) bulb(x, SIGN.y + SIGN.h - 2);
  for (let y = SIGN.y + SIGN.h - 8; y > SIGN.y; y -= 6) bulb(SIGN.x, y);

  // Lake shimmer
  g.fillStyle = "rgba(255,255,255,0.55)";
  for (let i = 0; i < 9; i++) {
    const a = i * 0.7 + t * 0.4;
    const x = LAKE.cx + Math.cos(a * 1.3) * (LAKE.rx - 12) * ((i % 3) / 3 + 0.3);
    const y = LAKE.cy + Math.sin(a) * (LAKE.ry - 8) * ((i % 2) * 0.5 + 0.4);
    g.fillRect(Math.round(x), Math.round(y), 4, 1);
  }
  // Waving chequered flags either side of the start line
  const nx = -Math.sin(start.ang);
  const ny = Math.cos(start.ang);
  for (const side of [-1, 1]) {
    const px = Math.round(start.x + nx * 24 * side);
    const py = Math.round(start.y + ny * 24 * side);
    g.fillStyle = "#ccc";
    g.fillRect(px, py - 14, 1, 16);
    for (let i = 0; i < 4; i++)
      for (let j = 0; j < 3; j++) {
        const wy = Math.round(Math.sin(t * 8 + i * 0.9) * 1.5);
        g.fillStyle = (i + j) % 2 ? "#000" : "#fff";
        g.fillRect(px + 1 + i * 2, py - 14 + j * 2 + wy, 2, 2);
      }
  }
}

/** Blimp + its shadow, drawn above the cars. */
export function drawBlimp(g: CanvasRenderingContext2D, now: number, font: string) {
  const t = now / 1000;
  const x = Math.round(((t * 10) % (W + 200)) - 100);
  const y = Math.round(150 + Math.sin(t * 0.5) * 6);
  // shadow
  g.fillStyle = "rgba(0,0,0,0.28)";
  g.beginPath();
  g.ellipse(x + 18, y + 46, 30, 8, 0, 0, Math.PI * 2);
  g.fill();
  // fins
  g.fillStyle = "#b0b0b8";
  g.fillRect(x - 34, y - 9, 6, 18);
  // body
  g.fillStyle = "#000";
  g.beginPath();
  g.ellipse(x, y, 33, 11, 0, 0, Math.PI * 2);
  g.fill();
  g.fillStyle = "#e6e6ea";
  g.beginPath();
  g.ellipse(x, y, 32, 10, 0, 0, Math.PI * 2);
  g.fill();
  g.fillStyle = "#ffffff";
  g.fillRect(x - 18, y - 7, 30, 2);
  // banner
  g.fillStyle = "#e10600";
  g.fillRect(x - 22, y - 3, 44, 7);
  g.font = `5px ${font}`;
  g.fillStyle = "#ffe600";
  g.fillText("PIT WALL", x - 20, y + 3);
  // gondola
  g.fillStyle = "#333";
  g.fillRect(x - 5, y + 10, 10, 3);
  // blinking light
  if (Math.floor(t * 2) % 2) {
    g.fillStyle = "#ff2a2a";
    g.fillRect(x + 31, y - 1, 2, 2);
  }
}

export function burst(particles: Particle[], x: number, y: number, color: string) {
  const colors = [color, "#ffe600", "#ffffff", "#ff2a2a", "#00e5ff"];
  for (let i = 0; i < 46; i++) {
    const a = Math.random() * Math.PI * 2;
    const v = 30 + Math.random() * 70;
    particles.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 50, c: colors[i % colors.length], life: 1.4 + Math.random() * 0.8 });
  }
}

export function drawParticles(g: CanvasRenderingContext2D, particles: Particle[], dt: number) {
  for (let i = particles.length - 1; i >= 0; i--) {
    const p = particles[i];
    p.life -= dt;
    if (p.life <= 0) {
      particles.splice(i, 1);
      continue;
    }
    p.vy += 90 * dt;
    p.vx *= 0.98;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    g.fillStyle = p.c;
    g.fillRect(Math.round(p.x), Math.round(p.y), 2, 2);
  }
}
