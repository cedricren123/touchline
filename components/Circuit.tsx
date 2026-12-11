"use client";

import { useEffect, useRef } from "react";
import { fanCap, fanPoints, totalPoints, type Car, type FanBoost, type Kind, type RaceEvent } from "@/lib/race-types";

/* ------------------------------------------------------------------ *
 * Top-down pixel race circuit, rendered on a low-res canvas.
 * Every car laps continuously; its distance relative to the leader
 * comes from its points, so scoring makes it accelerate and overtake.
 * ------------------------------------------------------------------ */

const W = 640;
const H = 360;
import { TRACK_D } from "./trackPath";
import { drawCarSprite, drawCrown, rainbow } from "./carSprite";
import { buildScenery, drawAmbient, drawBlimp, burst, drawParticles, type Particle, type SceneOpts } from "./scenery";
export { TRACK_D };

const SAMPLES = 1600;
const CRUISE = 1 / 40; // laps per second for the whole field
const CATCH_UP = 0.03; // extra laps/sec a scoring car can gain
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
  x?: number;
  y?: number;
  livery: string;
  decor: string[];
  fan: number; // 0..1 of fan cap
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
  boost = null,
  tilt = false,
  onOvertake,
  className = "",
  scene: sceneOpts,
}: {
  cars: Car[];
  latest: RaceEvent | null;
  boost?: FanBoost | null;
  tilt?: boolean;
  onOvertake?: (o: Overtake) => void;
  className?: string;
  /** Race branding painted into the scenery (infield billboard + boards). */
  scene?: SceneOpts;
}) {
  const sceneKey = JSON.stringify(sceneOpts ?? null);
  const sceneRef = useRef({ key: sceneKey, opts: sceneOpts });
  sceneRef.current.opts = sceneOpts;
  sceneRef.current.key = sceneKey;
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const sims = useRef(new Map<string, Sim>());
  const sparkQueue = useRef<string[]>([]);
  const fxQueue = useRef<{ id: string; kind: Kind }[]>([]);
  const tiltRef = useRef(tilt);
  tiltRef.current = tilt;
  const overtakeRef = useRef(onOvertake);
  overtakeRef.current = onOvertake;

  // Sync race targets from standings.
  useEffect(() => {
    const map = sims.current;
    const leader = cars[0] ? totalPoints(cars[0]) : 0;
    const last = cars.length ? totalPoints(cars[cars.length - 1]) : 0;
    const spread = leader - last;
    const scale = spread > 0 ? Math.min(0.012, 0.72 / spread) : 0.012;
    let prev = Infinity;
    const seen = new Set<string>();
    cars.slice(0, 16).forEach((c, i) => {
      let t = -(leader - totalPoints(c)) * scale;
      const fan = fanCap(c) > 0 ? Math.min(1, fanPoints(c) / fanCap(c)) : 0;
      if (t > prev - MIN_SPACING) t = prev - MIN_SPACING;
      prev = t;
      seen.add(c.id);
      const s = map.get(c.id);
      if (s) {
        s.target = t;
        s.pos = i + 1;
        s.color = c.color;
        s.code = code(c.display_name);
        s.livery = c.livery ?? "solid";
        s.decor = c.decor ?? [];
        s.fan = fan;
      } else {
        map.set(c.id, { id: c.id, color: c.color, code: code(c.display_name), d: t, target: t, lane: 0, pos: i + 1, hold: 0, trail: [], phase: Math.random() * 6.28, livery: c.livery ?? "solid", decor: c.decor ?? [], fan });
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
    if (latest.kind === "pit") s.hold = 2.2;
    if (latest.kind === "spin") s.hold = 1.4;
    fxQueue.current.push({ id: latest.car_id, kind: latest.kind });
  }, [latest]);

  // Fan boost sparks.
  useEffect(() => {
    if (boost) sparkQueue.current.push(boost.car_id);
  }, [boost]);

  // Render loop.
  useEffect(() => {
    const canvas = canvasRef.current!;
    const g = canvas.getContext("2d")!;
    g.imageSmoothingEnabled = false;
    const font = getComputedStyle(document.body).getPropertyValue("--font-press-start").trim() || "monospace";
    const pts = sampleTrack();
    let builtKey = sceneRef.current.key;
    let scene = buildScenery(pts, font, sceneRef.current.opts);
    document.fonts?.ready.then(() => (scene = buildScenery(pts, font, sceneRef.current.opts)));
    const particles: Particle[] = [];
    let excite = 0;

    let base = 0;
    let last = performance.now();
    const born = last;
    let order: string[] = [];
    let raf = 0;
    let overtakeKey = 0;
    let shakeUntil = 0;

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
            const ps = sims.current.get(id);
            if (ps?.x !== undefined && ps.y !== undefined) burst(particles, ps.x, ps.y, ps.color);
            excite = 1;
          }
        });
      }
      order = nextOrder;

      // Draw
      excite = Math.max(0, excite - dt * 0.35);
      for (const id of sparkQueue.current.splice(0)) {
        const sp = sims.current.get(id);
        if (sp?.x === undefined || sp.y === undefined) continue;
        for (let i = 0; i < 10; i++) {
          const a = Math.random() * Math.PI * 2;
          const v = 25 + Math.random() * 35;
          particles.push({ x: sp.x, y: sp.y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 30, c: i % 2 ? "#00e5ff" : "#ffe600", life: 0.5 + Math.random() * 0.3 });
        }
      }
      // Event bursts: DRS boost burst, spin = tyre smoke + screen shake, pit = smoke puffs.
      for (const { id, kind } of fxQueue.current.splice(0)) {
        const sp = sims.current.get(id);
        if (sp?.x === undefined || sp.y === undefined) continue;
        if (kind === "drs") {
          for (let i = 0; i < 18; i++) {
            const a = Math.random() * Math.PI * 2;
            const v = 30 + Math.random() * 50;
            particles.push({ x: sp.x, y: sp.y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, c: i % 3 ? "#39ff14" : "#ffffff", life: 0.4 + Math.random() * 0.3 });
          }
          excite = Math.max(excite, 0.6);
        }
        if (kind === "spin") {
          shakeUntil = now + 550;
          excite = Math.max(excite, 0.8);
        }
      }
      if (builtKey !== sceneRef.current.key) {
        builtKey = sceneRef.current.key;
        scene = buildScenery(pts, font, sceneRef.current.opts);
      }
      const shaking = now < shakeUntil;
      if (shaking) {
        g.fillStyle = "#000";
        g.fillRect(0, 0, W, H);
        g.save();
        g.translate(Math.round((Math.random() - 0.5) * 6), Math.round((Math.random() - 0.5) * 6));
      }
      g.drawImage(scene.bg, 0, 0);
      drawAmbient(g, now, scene.fans, excite, scene.start);
      const drawList = [...list].sort((a, b) => a.d - b.d); // leaders on top
      for (const s of drawList) {
        const lane = s.lane + Math.sin(now / 700 + s.phase) * 1.2;
        const p = at(pts, base + s.d);
        const nx = -Math.sin(p.ang);
        const ny = Math.cos(p.ang);
        const x = Math.round(p.x + nx * lane);
        const y = Math.round(p.y + ny * lane);
        s.x = x;
        s.y = y;
        const fx = s.fx && now - s.fx.t0 < 2600 ? s.fx : undefined;

        // DRS trail
        s.trail.push({ x, y });
        if (s.trail.length > 14) s.trail.shift();
        if (s.decor.includes("rainbow_trail") && fx?.kind !== "drs") {
          s.trail.forEach((t, i) => {
            g.globalAlpha = (i / s.trail.length) * 0.7;
            g.fillStyle = rainbow(i * 28 + now / 5);
            g.fillRect(t.x - 2, t.y - 2, 4, 3);
          });
          g.globalAlpha = 1;
        }
        if (fx?.kind === "drs") {
          // speed lines streaming off the back of the car
          const bx = -Math.cos(p.ang);
          const by = -Math.sin(p.ang);
          g.fillStyle = "rgba(255,255,255,0.85)";
          for (let i = 0; i < 5; i++) {
            const off = (i - 2) * 3;
            const len = 10 + ((now / 30 + i * 7) % 14);
            for (let j = 6; j < len + 6; j += 2)
              g.fillRect(Math.round(x + bx * j + nx * off), Math.round(y + by * j + ny * off), 1, 1);
          }
          s.trail.forEach((t, i) => {
            g.globalAlpha = (i / s.trail.length) * 0.6;
            g.fillStyle = i % 2 ? "#39ff14" : s.color;
            g.fillRect(t.x - 2, t.y - 2, 4, 4);
          });
          g.globalAlpha = 1;
        }
        // Pit: smoke puffs rising while stopped
        if (fx?.kind === "pit" && s.hold > 0) {
          for (let i = 0; i < 5; i++) {
            const r = ((now - fx.t0) / 90 + i * 6) % 24;
            g.fillStyle = `rgba(200,200,200,${0.55 - r / 50})`;
            g.fillRect(Math.round(x - 8 + i * 4), Math.round(y - 4 - r), 4, 4);
          }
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
        drawCarSprite(g, { color: s.color, livery: s.livery, decor: s.decor }, now);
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
        if (s.decor.includes("crown")) drawCrown(g, x, ty - 7);
        if (s.fan > 0) {
          g.fillStyle = "#000";
          g.fillRect(x - 10, y + 10, 20, 4);
          g.fillStyle = "#00e5ff";
          g.fillRect(x - 9, y + 11, Math.max(1, Math.round(18 * s.fan)), 2);
        }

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
          if (fx.kind === "pit" && s.hold > 0) {
            // PIT board held out over the car
            g.fillStyle = "#000";
            g.fillRect(x + 9, y - 9, 22, 12);
            g.fillStyle = "#ff8c00";
            g.fillRect(x + 10, y - 8, 20, 10);
            g.fillStyle = "#000";
            g.font = `6px ${font}`;
            g.fillText("PIT", x + 11, y);
            g.fillStyle = "#888";
            g.fillRect(x + 19, y + 2, 2, 6);
          }
          if (fx.kind === "track_limits") {
            // waving yellow flag
            g.fillStyle = "#fff";
            g.fillRect(x + 9, y - 12, 1, 14);
            for (let c = 0; c < 8; c++) {
              const wave = Math.round(Math.sin(now / 90 + c * 0.9) * 1.5);
              g.fillStyle = c % 2 ? "#ffe600" : "#ffd000";
              g.fillRect(x + 10 + c, y - 12 + wave, 1, 6);
            }
          }
        }
      }

      drawParticles(g, particles, dt);
      if (!tiltRef.current) drawBlimp(g, now, font); // projector: nothing ever floats over the lanes
      if (shaking) g.restore();
      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(raf);
  }, []);

  return (
    <div className={`relative [container-type:inline-size] ${className}`} style={tilt ? { perspective: "1400px" } : undefined}>
      <div
        className="relative"
        style={
          tilt
            ? { transform: "rotateX(30deg) scale(0.98)", transformOrigin: "50% 60%", transformStyle: "preserve-3d", boxShadow: "0 40px 60px rgba(0,0,0,.6)" }
            : undefined
        }
      >
        <canvas ref={canvasRef} width={W} height={H} className="block h-auto w-full [image-rendering:pixelated]" />
      </div>
    </div>
  );
}
