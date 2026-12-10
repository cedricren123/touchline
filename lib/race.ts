import { supabaseAdmin } from "./supabase";

export type Kind = "drs" | "tyres" | "pit" | "spin" | "track_limits" | "lap";

export interface Car {
  id: string;
  repo_full_name: string;
  display_name: string;
  avatar_url: string | null;
  color: string;
  points: number;
  commits: number;
  last_checked: string | null;
  created_at: string;
}

export interface RaceEvent {
  id: number;
  car_id: string;
  sha: string;
  kind: Kind;
  points: number;
  message: string | null;
  commentary: string | null;
  created_at: string;
}

export const PALETTE = ["#ff2a2a", "#ffe600", "#00e5ff", "#39ff14", "#ff00d4", "#ff8c00", "#7c4dff", "#00ffa3", "#ff5c8a", "#4dd2ff", "#c6ff00", "#ffffff"];

export function raceStart(): Date {
  const env = process.env.MATCH_START;
  if (env && !isNaN(Date.parse(env))) return new Date(env);
  const d = new Date();
  d.setUTCHours(0, 0, 0, 0); // fallback: start of today
  return d;
}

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
Write ONE commentary line per event: max 20 words, use the builder's name, specific to what the commit did, playful and kind, never mocking.
Return ONLY JSON: {"lines": [string, ...]} with exactly ${items.length} lines in the same order.

Events:
${list}`;
  const primary = process.env.GEMINI_MODEL || "gemini-flash-latest";
  const models = [...new Set([primary, "gemini-flash-lite-latest"])];
  for (const [i, model] of models.entries()) {
    try {
      const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-goog-api-key": process.env.GEMINI_API_KEY! },
        body: JSON.stringify({
          contents: [{ role: "user", parts: [{ text: prompt }] }],
          generationConfig: { responseMimeType: "application/json", temperature: 0.9 },
        }),
        signal: AbortSignal.timeout(i === models.length - 1 ? 20_000 : 12_000),
      });
      if (!res.ok) {
        console.error("Gemini", model, res.status);
        continue;
      }
      const json = await res.json();
      const text: string = json.candidates?.[0]?.content?.parts?.map((p: any) => p.text ?? "").join("") ?? "";
      const parsed = JSON.parse(text.replace(/^```(json)?|```$/g, "").trim());
      const lines = Array.isArray(parsed) ? parsed : parsed.lines;
      if (Array.isArray(lines)) return lines.map((l) => String(l ?? ""));
    } catch (e) {
      console.error("Gemini", model, String(e));
    }
  }
  return null;
}

const THROTTLE_MS = 20_000;

/** Run a tick for the given cars (or all). Idempotent; safe to overlap. */
export async function tick(carIds?: string[], force = false) {
  const db = supabaseAdmin();
  let q = db.from("cars").select("*");
  if (carIds) q = q.in("id", carIds);
  const { data: cars, error } = await q;
  if (error) throw error;

  const now = Date.now();
  const due = (cars as Car[]).filter(
    (c) => force || !c.last_checked || now - new Date(c.last_checked).getTime() > THROTTLE_MS,
  );
  if (!due.length) return { checked: 0, inserted: 0 };

  // Claim the cars first so overlapping ticks mostly skip them.
  await db.from("cars").update({ last_checked: new Date().toISOString() }).in("id", due.map((c) => c.id));

  const since = raceStart().toISOString();
  const pending: Pending[] = [];

  await Promise.all(
    due.map(async (car) => {
      try {
        const list: any[] = await gh(`/repos/${car.repo_full_name}/commits?since=${since}&per_page=100`);
        if (!list.length) return;
        const { data: seen } = await db.from("race_events").select("sha").eq("car_id", car.id);
        const seenSet = new Set((seen ?? []).map((r) => r.sha));
        const fresh = list.filter((c) => !seenSet.has(c.sha)).slice(0, 30);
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
    // Oldest first so the ticker reads chronologically.
    pending.reverse();
    const lines = (await commentate(pending)) ?? [];
    const rows = pending.map((p, i) => ({
      car_id: p.car_id,
      sha: p.sha,
      kind: p.kind,
      points: p.points,
      message: p.message,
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
