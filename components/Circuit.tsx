"use client";

import { useEffect, useRef } from "react";
import type { Car, Kind, RaceEvent } from "@/lib/race-types";

/* ------------------------------------------------------------------ *
 * Top-down pixel race circuit, rendered on a low-res canvas.
 * Every car laps continuously; its distance relative to the leader
 * comes from its points, so scoring makes it accelerate and overtake.
 * ------------------------------------------------------------------ */

const W = 640;
const H = 360;
export const TRACK_D =
  "M 120 318 L 440 318 C 545 318 602 298 602 238 C 602 188 562 170 520 180 L 425 200 C 380 208 368 168 400 148 C 432 128 520 140 560 100 C 592 68 572 42 520 42 L 185 42 C 105 42 62 82 80 130 C 95 170 160 160 180 200 C 195 236 150 250 110 256 C 58 264 40 318 120 318 Z";

const SAMPLES = 1600;
const CRUISE = 1 / 40; // laps per second for the whole field
const CATCH_UP = 0.075; // extra laps/sec a scoring car can gain
const MIN_SPACING = 0.02; // min gap between consecutive cars (laps)

type Pt = { x: number; y: number };
type Fx = { kind: Kind; pts: number; t0: number };

interface Sim {
  id: string;
  color: string;
  code: string;
  d: number; // displayed offset from the pack (laps)
  target: number;
  lane: number;
  pos: number;
  hold: number; // seconds left stopped (pit / spin)
  fx?: Fx;
  trail: Pt[];
  phase: number;
}

export interface Overtake {
  passer: string;
  passed: string;
  pos: number;
  key: number;
}

function code(name: string) {
  return (name.replace(/[^a-z0-9]/gi, "").slice(0, 3) || "???").toUpperCase();
}

function sampleTrack(): Pt[] {
  const ns = "http://www.w3.org/2000/svg";
  const svg = document.createElementNS(ns, "svg");
  const path = document.createElementNS(ns, "path");
  path.setAttribute("d", TRACK_D);
  svg.appendChild(path);
  svg.setAttribute("style", "position:absolute;width:0;height:0;visibility:hidden");
  document.body.appendChild(svg);
  const len = path.getTotalLength();
  const pts: Pt[] = [];
  for (let i = 0; i < SAMPLES; i++) {
    const q = path.getPointAtLength((len * i) / SAMPLES);
    pts.push({ x: q.x, y: q.y });
  }
  svg.remove();
  return pts;
}

function at(pts: Pt[], f: number) {
  const n = pts.length;
  const x = (((f % 1) + 1) % 1) * n;
  const i = Math.floor(x);
  const t = x - i;
  const a = pts[i % n];
  const b = pts[(i + 1) % n];
  const p0 = pts[(i - 4 + n) % n];
  const p1 = pts[(i + 4) % n];
  return { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t, ang: Math.atan2(p1.y - p0.y, p1.x - p0.x) };
}

function drawBackground(pts: Pt[], font: string): HTMLCanvasElement {
  const c = document.createElement("canvas");
  c.width = W;
  c.height = H;
  const g = c.getContext("2d")!;
  g.imageSmoothingEnabled = false;

  // Grass with mown checker
  g.fillStyle = "#0e3d1f";
  g.fillRect(0, 0, W, H);
  g.fillStyle = "#114a26";
  for (let y = 0; y < H; y += 16) for (let x = (y / 16) % 2 ? 0 : 16; x < W; x += 32) g.fillRect(x, y, 16, 16);

  // Gravel traps on the big corners
  g.fillStyle = "#6b5a3a";
  for (const [x, y, r] of [
    [612, 250, 26],
    [70, 100, 22],
    [575, 50, 22],
  ])
    g.beginPath(), g.arc(x, y, r, 0, Math.PI * 2), g.fill();

  // Grandstand along the top straight with pixel crowd
  g.fillStyle = "#2a2a33";
  g.fillRect(200, 4, 300, 18);
  const crowd = ["#ff2a2a", "#ffe600", "#00e5ff", "#ffffff", "#ff00d4", "#39ff14"];
  for (let x = 202; x < 498; x += 3)
    for (let y = 6; y < 20; y += 4) {
      g.fillStyle = crowd[(x * 7 + y * 13) % crowd.length];
      g.fillRect(x, y, 2, 2);
    }

  const track = new Path2D(TRACK_D);
  g.lineJoin = "round";
  g.lineCap = "round";
  // Kerbs: red base + white dashes, wider than the asphalt
  g.strokeStyle = "#e10600";
  g.lineWidth = 34;
  g.stroke(track);
  g.strokeStyle = "#f2f2f2";
  g.setLineDash([6, 6]);
  g.stroke(track);
  g.setLineDash([]);
  // Asphalt
  g.strokeStyle = "#34343c";
  g.lineWidth = 28;
  g.stroke(track);
  // Racing line hint
  g.strokeStyle = "rgba(255,255,255,0.12)";
  g.lineWidth = 1;
  g.setLineDash([8, 10]);
  g.stroke(track);
  g.setLineDash([]);

  // Chequered start/finish line across the track at sample 0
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

  // Pit wall sign
  g.font = `8px ${font}`;
  g.fillStyle = "#ffe600";
  g.fillText("PIT WALL", 250, 345);
  return c;
}

function drawCar(g: CanvasRenderingContext2D, color: string) {
  // Facing +x, ~14x8 px
  g.fillStyle = "#0a0a0a";
  g.fillRect(-6, -5, 3, 2);
  g.fillRect(-6, 3, 3, 2);
  g.fillRect(3, -5, 3, 2);
  g.fillRect(3, 3, 3, 2);
  g.fillStyle = color;
  g.fillRect(-6, -2, 12, 4); // body
  g.fillRect(6, -1, 2, 2); // nose
  g.fillRect(-8, -4, 2, 8); // rear wing
  g.fillStyle = "#222";
  g.fillRect(7, -4, 1, 8); // front wing
  g.fillStyle = "#ffe600";
  g.fillRect(-1, -1, 2, 2); // helmet
}

const FX_LABEL: Record<Kind, [string, string]> = {
  drs: ["DRS!", "#39ff14"],
  tyres: ["TYRES", "#00e5ff"],
  pit: ["PIT", "#ff8c00"],
  spin: ["SPIN!", "#ff2a2a"],
  track_limits: ["WIDE!", "#ffe600"],
  lap: ["", "#ffffff"],
};

export default function Circuit({
  cars,
  latest,
  tilt = false,
  onOvertake,
  className = "",
}: {
  cars: Car[];
  latest: RaceEvent | null;
  tilt?: boolean;
  onOvertake?: (o: Overtake) => void;
  className?: string;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const sims = useRef(new Map<string, Sim>());
  const overtakeRef = useRef(onOvertake);
  overtakeRef.current = onOvertake;

  // Sync race targets from standings.
  useEffect(() => {
    const map = sims.current;
    const leader = cars[0]?.points ?? 0;
    const last = cars[cars.length - 1]?.points ?? 0;
    const spread = leader - last;
    const scale = spread > 0 ? Math.min(0.012, 0.72 / spread) : 0.012;
    let prev = Infinity;
    const seen = new Set<string>();
    cars.slice(0, 16).forEach((c, i) => {
      let t = -(leader - c.points) * scale;
      if (t > prev - MIN_SPACING) t = prev - MIN_SPACING;
      prev = t;
      seen.add(c.id);
      const s = map.get(c.id);
      if (s) {
        s.target = t;
        s.pos = i + 1;
        s.color = c.color;
      } else {
        map.set(c.id, { id: c.id, color: c.color, code: code(c.display_name), d: t, target: t, lane: 0, pos: i + 1, hold: 0, trail: [], phase: Math.random() * 6.28 });
      }
    });
    for (const id of map.keys()) if (!seen.has(id)) map.delete(id);
  }, [cars]);

  // Event effects.
  useEffect(() => {
    if (!latest) return;
    const s = sims.current.get(latest.car_id);
    if (!s) return;
    s.fx = { kind: latest.kind, pts: latest.points, t0: performance.now() };
    if (latest.kind === "pit") s.hold = 1.6;
    if (latest.kind === "spin") s.hold = 1.2;
  }, [latest]);

  // Render loop.
  useEffect(() => {
    const canvas = canvasRef.current!;
    const g = canvas.getContext("2d")!;
    g.imageSmoothingEnabled = false;
    const font = getComputedStyle(document.body).getPropertyValue("--font-press-start").trim() || "monospace";
    const pts = sampleTrack();
    let bg = drawBackground(pts, font);
    document.fonts?.ready.then(() => (bg = drawBackground(pts, font)));

    let base = 0;
    let last = performance.now();
    const born = last;
    let order: string[] = [];
    let raf = 0;
    let overtakeKey = 0;

    const frame = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      base += CRUISE * dt;
      const list = [...sims.current.values()];

      // Physics
      for (const s of list) {
        if (s.hold > 0) {
          s.hold -= dt;
          s.d -= CRUISE * dt; // standing still while the field moves on
        } else {
          const diff = s.target - s.d;
          const up = CATCH_UP * dt;
          const down = CRUISE * 0.7 * dt; // never drive backwards
          s.d += Math.max(-down, Math.min(up, diff));
        }
      }

      // Lanes: pull out to pass when closing on a car just ahead.
      for (const s of list) {
        const closing = s.target - s.d > 0.003 && s.hold <= 0;
        let want = 0;
        if (closing) {
          for (const o of list) {
            if (o === s) continue;
            const ahead = o.d - s.d;
            if (ahead > -0.012 && ahead < 0.035) want = o.lane > 3 ? -8 : 8;
          }
        }
        const fx = s.fx;
        if (fx?.kind === "track_limits" && now - fx.t0 < 2200) want = 15;
        if (fx?.kind === "pit" && now - fx.t0 < 2000) want = -11;
        s.lane += Math.max(-30 * dt, Math.min(30 * dt, want - s.lane));
      }

      // Overtake detection on physical order.
      const nextOrder = [...list].sort((a, b) => b.d - a.d).map((s) => s.id);
      if (now - born > 3000 && order.length) {
        nextOrder.forEach((id, i) => {
          const was = order.indexOf(id);
          const behind = nextOrder[i + 1];
          if (was > i && behind && order.indexOf(behind) < was && order.indexOf(behind) !== -1) {
            overtakeRef.current?.({ passer: id, passed: behind, pos: i + 1, key: ++overtakeKey });
          }
        });
      }
      order = nextOrder;

      // Draw
      g.drawImage(bg, 0, 0);
      const drawList = [...list].sort((a, b) => a.d - b.d); // leaders on top
      for (const s of drawList) {
        const lane = s.lane + Math.sin(now / 700 + s.phase) * 1.2;
        const p = at(pts, base + s.d);
        const nx = -Math.sin(p.ang);
        const ny = Math.cos(p.ang);
        const x = Math.round(p.x + nx * lane);
        const y = Math.round(p.y + ny * lane);
        const fx = s.fx && now - s.fx.t0 < 2600 ? s.fx : undefined;

        // DRS trail
        s.trail.push({ x, y });
        if (s.trail.length > 14) s.trail.shift();
        if (fx?.kind === "drs") {
          s.trail.forEach((t, i) => {
            g.globalAlpha = (i / s.trail.length) * 0.6;
            g.fillStyle = i % 2 ? "#39ff14" : s.color;
            g.fillRect(t.x - 2, t.y - 2, 4, 4);
          });
          g.globalAlpha = 1;
        }
        // Spin smoke
        if (fx?.kind === "spin") {
          for (let i = 0; i < 6; i++) {
            const r = ((now - fx.t0) / 60 + i * 5) % 18;
            g.fillStyle = `rgba(220,220,220,${0.5 - r / 40})`;
            g.fillRect(x + Math.cos(i * 1.7) * r - 2, y + Math.sin(i * 1.7) * r - 2, 4, 4);
          }
        }

        g.save();
        g.translate(x, y);
        let rot = p.ang;
        if (fx?.kind === "spin") rot += Math.min(1, (now - fx.t0) / 1200) * Math.PI * 4;
        g.rotate(Math.round(rot / (Math.PI / 16)) * (Math.PI / 16)); // 16-direction sprite feel
        g.scale(1.5, 1.5);
        drawCar(g, s.color);
        g.restore();

        // Tag: position + 3-letter code
        g.font = `8px ${font}`;
        const tag = `${s.pos} ${s.code}`;
        const tw = g.measureText(tag).width + 4;
        const tx = x - tw / 2;
        const ty = y - 22;
        g.fillStyle = s.pos === 1 ? "#ffe600" : "#000";
        g.fillRect(tx, ty, tw, 11);
        g.fillStyle = s.pos === 1 ? "#000" : s.color;
        g.fillText(tag, tx + 2, ty + 9.5);

        // Event pop-up: label + points float
        if (fx) {
          const k = (now - fx.t0) / 2600;
          const [label, col] = FX_LABEL[fx.kind];
          g.font = `8px ${font}`;
          g.fillStyle = "#000";
          const txt = `${label}${label ? " " : ""}${fx.pts > 0 ? "+" : ""}${fx.pts}`;
          g.fillText(txt, x - 14 + 1, y - 28 - k * 16 + 1);
          g.fillStyle = col;
          g.fillText(txt, x - 14, y - 28 - k * 16);
          if (fx.kind === "pit") g.fillText("🔧", x + 10, y + 4);
          if (fx.kind === "track_limits") {
            g.fillStyle = "#ffe600";
            g.fillRect(x + 10, y - 8, 6, 4);
            g.fillStyle = "#fff";
            g.fillRect(x + 9, y - 8, 1, 10);
          }
        }
      }

      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(raf);
  }, []);

  return (
    <div className={`relative ${className}`} style={tilt ? { perspective: "1400px" } : undefined}>
      <canvas
        ref={canvasRef}
        width={W}
        height={H}
        className="block h-auto w-full [image-rendering:pixelated]"
        style={
          tilt
            ? { transform: "rotateX(30deg) scale(0.98)", transformOrigin: "50% 60%", boxShadow: "0 40px 60px rgba(0,0,0,.6)" }
            : undefined
        }
      />
    </div>
  );
}
