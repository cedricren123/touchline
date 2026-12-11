import { supabaseAdmin } from "./supabase";

import type { Car, Kind } from "./race-types";
export type { Car, Kind, RaceEvent } from "./race-types";

export const PALETTE = ["#ff2a2a", "#ffe600", "#00e5ff", "#39ff14", "#ff00d4", "#ff8c00", "#7c4dff", "#00ffa3", "#ff5c8a", "#4dd2ff", "#c6ff00", "#ffffff"];

export function parseRepo(input: string): string | null {
  const s = String(input ?? "").trim().replace(/\.git$/, "").replace(/\/+$/, "");
  const m = s.match(/github\.com[/:]([\w.-]+)\/([\w.-]+)/i) ?? s.match(/^([\w.-]+)\/([\w.-]+)$/);
  return m ? `${m[1]}/${m[2]}` : null;
}

export async function gh(path: string) {
  const res = await fetch(`https://api.github.com${path}`, {
    headers: {
      Authorization: `Bearer ${process.env.GITHUB_TOKEN}`,
      Accept: "application/vnd.github+json",
      "User-Agent": "pit-wall-app",
    },
    cache: "no-store",
  });
  if (!res.ok) throw Object.assign(new Error(`GitHub ${res.status}`), { status: res.status });
  return res.json();
}

const CONFIG_FILE = /(^|\/)(package(-lock)?\.json|pnpm-lock\.yaml|yarn\.lock|bun\.lockb?|tsconfig.*\.json|[^/]*\.config\.[cm]?[jt]s|\.[^/]+|[^/]*\.(ya?ml|toml|ini|lock))$/i;

export const POINTS: Record<Kind, number> = { drs: 10, tyres: 5, pit: 3, spin: -5, track_limits: 2, lap: 4 };

export function classify(message: string, additions: number, deletions: number, files: string[]): Kind {
  const m = message.toLowerCase();
  if (/\brevert/.test(m)) return "spin";
  if (/\b(fix|fixes|fixed|bug|bugs|hotfix)\b/.test(m)) return "pit";
  if (/\b(wip|temp|hack|todo)\b/.test(m)) return "track_limits";
  if (/\b(add|adds|added|feat|feature|implement|implements|create|creates|created)\b/.test(m) || additions > 3 * deletions) return "drs";
  if (/\b(refactor|rename|renamed|style|cleanup)\b/.test(m) || (files.length > 0 && files.every((f) => CONFIG_FILE.test(f)))) return "tyres";
  return "lap";
}

const FALLBACK: Record<Kind, (n: string, m: string) => string> = {
  drs: (n, m) => `DRS open! ${n} storms down the straight with "${m}"!`,
  tyres: (n, m) => `${n} pits for fresh tyres: "${m}". Lovely tidy work!`,
  pit: (n, m) => `Quick stop for ${n}! The crew patches it up: "${m}".`,
  spin: (n, m) => `Oh, ${n} has spun! A revert, "${m}", but they'll rejoin!`,
  track_limits: (n, m) => `${n} running wide on the limits with "${m}". Cheeky!`,
  lap: (n, m) => `${n} reels off another tidy lap: "${m}".`,
};

interface Pending {
  car_id: string;
  commit_at: string;
  sha: string;
  kind: Kind;
  points: number;
  message: string;
  name: string;
  additions: number;
  deletions: number;
  files: string[];
}

async function commentate(items: Pending[]): Promise<string[] | null> {
  if (!items.length) return [];
  const list = items
    .map((p, i) => `${i}. ${p.name} | ${p.kind} | "${p.message}" | +${p.additions}/-${p.deletions} | ${p.files.slice(0, 3).join(", ")}`)
    .join("\n");
  const prompt = `You are an excited British F1 TV commentator. A hackathon is a race: each builder's GitHub repo is a car, each commit moves it forward.
Event kinds: drs = big feature (overtake on the straight), tyres = refactor/config (pit for fresh tyres), pit = bug fix (pit stop), spin = revert, track_limits = WIP/hacky commit, lap = steady progress.
Write ONE commentary line per event: max 20 words, use the builder's name, specific to what the commit did, playful and kind, never mocking. Refer to builders by name; never use gendered pronouns (use "they" if needed).
Return ONLY JSON: {"lines": [string, ...]} with exactly ${items.length} lines in the same order.

Events:
${list}`;
  const primary = process.env.GEMINI_MODEL || "gemini-flash-latest";
  // Attempt 1: primary model. If it errors or returns empty, wait 2s and retry once
  // (on flash-lite, which is far less likely to be overloaded). Then the caller falls back.
  const attempts = [
    { model: primary, timeout: 14_000 },
    { model: "gemini-flash-lite-latest", timeout: 20_000 },
  ];
  for (const [i, { model, timeout }] of attempts.entries()) {
    if (i > 0) await new Promise((r) => setTimeout(r, 2000));
    try {
      const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-goog-api-key": process.env.GEMINI_API_KEY! },
        body: JSON.stringify({
          contents: [{ role: "user", parts: [{ text: prompt }] }],
          generationConfig: { responseMimeType: "application/json", temperature: 0.9 },
        }),
        signal: AbortSignal.timeout(timeout),
      });
      if (!res.ok) {
        console.error("Gemini", model, res.status);
        continue;
      }
      const json = await res.json();
      const text: string = json.candidates?.[0]?.content?.parts?.map((p: any) => p.text ?? "").join("") ?? "";
      const parsed = JSON.parse(text.replace(/^```(json)?|```$/g, "").trim());
      const lines = (Array.isArray(parsed) ? parsed : parsed.lines) as unknown[];
      const clean = Array.isArray(lines) ? lines.map((l) => String(l ?? "").trim()) : [];
      if (clean.length && clean.some(Boolean)) return clean;
      console.error("Gemini", model, "empty response");
    } catch (e) {
      console.error("Gemini", model, String(e));
    }
  }
  return null;
}

// Per-car poll throttle: fast for small grids (live pages tick every 10s), slower for big ones to protect the GitHub rate limit.
const throttleMs = (cars: number) => Math.min(60_000, Math.max(8_000, cars * 1_500));
const FINAL_TICK_MS = 5 * 60_000;

export interface RaceWindow {
  id: string;
  slug: string;
  start_at: string;
  end_at: string;
}

/** Tick every race that is live (or ended < 5 min ago, for the final tick). Optionally only one slug. */
export async function tickLive(slug?: string) {
  const db = supabaseAdmin();
  const now = new Date();
  let q = db
    .from("races")
    .select("id, slug, start_at, end_at")
    .lte("start_at", now.toISOString())
    .gte("end_at", new Date(now.getTime() - FINAL_TICK_MS).toISOString());
  if (slug) q = q.eq("slug", slug);
  const { data: races, error } = await q;
  if (error) throw error;
  let checked = 0;
  let inserted = 0;
  for (const r of races ?? []) {
    const res = await tickRace(r as RaceWindow);
    checked += res.checked;
    inserted += res.inserted;
  }
  return { races: races?.length ?? 0, checked, inserted };
}

/** Tick one race (optionally just some cars). Idempotent; safe to overlap. */
export async function tickRace(race: RaceWindow, carIds?: string[], force = false) {
  const db = supabaseAdmin();
  const nowMs = Date.now();
  const startMs = Date.parse(race.start_at);
  const endMs = Date.parse(race.end_at);
  if (nowMs < startMs || nowMs > endMs + FINAL_TICK_MS) return { checked: 0, inserted: 0 }; // not live: frozen

  let q = db.from("cars").select("*").eq("race_id", race.id);
  if (carIds) q = q.in("id", carIds);
  const { data: cars, error } = await q;
  if (error) throw error;

  const due = (cars as Car[]).filter(
    (c) => force || !c.last_checked || nowMs - new Date(c.last_checked).getTime() > throttleMs(cars?.length ?? 0),
  );
  if (!due.length) return { checked: 0, inserted: 0 };

  // Claim the cars first so overlapping ticks mostly skip them.
  await db.from("cars").update({ last_checked: new Date().toISOString() }).in("id", due.map((c) => c.id));

  const since = race.start_at;
  const until = new Date(Math.min(endMs, nowMs)).toISOString();
  const pending: Pending[] = [];

  await Promise.all(
    due.map(async (car) => {
      try {
        const list: any[] = await gh(
          `/repos/${car.repo_full_name}/commits?since=${encodeURIComponent(since)}&until=${encodeURIComponent(until)}&per_page=100`,
        );
        const inWindow = list.filter((c) => {
          const t = Date.parse(c.commit.committer?.date ?? c.commit.author?.date);
          return t >= startMs && t <= endMs;
        });
        if (!inWindow.length) return;
        const { data: seen } = await db.from("race_events").select("sha").eq("car_id", car.id);
        const seenSet = new Set((seen ?? []).map((r) => r.sha));
        const fresh = inWindow.filter((c) => !seenSet.has(c.sha)).slice(0, 30);
        const details = await Promise.all(fresh.map((c) => gh(`/repos/${car.repo_full_name}/commits/${c.sha}`).catch(() => null)));
        fresh.forEach((c, i) => {
          const d = details[i];
          const message = String(c.commit.message).split("\n")[0].slice(0, 140);
          const additions = d?.stats?.additions ?? 0;
          const deletions = d?.stats?.deletions ?? 0;
          const files: string[] = (d?.files ?? []).map((f: any) => f.filename);
          const kind = classify(message, additions, deletions, files);
          pending.push({
            car_id: car.id,
            commit_at: new Date(c.commit.committer?.date ?? c.commit.author?.date).toISOString(),
            sha: c.sha,
            kind,
            points: POINTS[kind],
            message,
            name: (c.commit.author?.name || c.author?.login || car.display_name).split(" ")[0],
            additions,
            deletions,
            files,
          });
        });
      } catch (e) {
        console.error("tick car", car.repo_full_name, String(e));
      }
    }),
  );

  let inserted = 0;
  if (pending.length) {
    pending.sort((a, b) => a.commit_at.localeCompare(b.commit_at)); // chronological ticker
    const lines = (await commentate(pending)) ?? []; // one batched Gemini call per race
    const rows = pending.map((p, i) => ({
      car_id: p.car_id,
      sha: p.sha,
      kind: p.kind,
      points: p.points,
      message: p.message,
      commit_at: p.commit_at,
      commentary: lines[i]?.trim() || FALLBACK[p.kind](p.name, p.message),
    }));
    const { data: ins, error: insErr } = await db
      .from("race_events")
      .upsert(rows, { onConflict: "car_id,sha", ignoreDuplicates: true })
      .select("id");
    if (insErr) console.error(insErr);
    inserted = ins?.length ?? 0;
  }

  await Promise.all(due.map((c) => db.rpc("recalc_car", { p_car: c.id })));
  return { checked: due.length, inserted };
}
