# 🏎️ PIT WALL — your code is racing

**Turn any hackathon into a live F1 race.** Everyone pastes their GitHub repo, each repo becomes a car, and every commit they push moves it around the track. An AI commentator calls the race live on the projector.

**▶ Live: [pitwall-race.vercel.app](https://pitwall-race.vercel.app)**

Built solo in 90 minutes at **Supabase Builder Day London** (10 Dec 2026), then turned into a product anyone can use.

https://github.com/user-attachments/assets/ca95e2d6-fec9-4c3a-ab70-bd5bc89151a4

**Results page:** podium, top moments and a shareable card.

<img width="1708" height="928" alt="Screenshot 2026-12-11 at 4 44 03 PM" src="https://github.com/user-attachments/assets/e2dfea68-9462-4fc2-abbf-5eb12fc711c5" />


---

## How it works

1. **Start a race.** Give it a name, a start time and a length (10–240 min). You get three links: one to join, one for the projector, and a private organiser link.
2. **Join the grid.** Builders paste their public GitHub repo. No accounts, no install.
3. **Push code to overtake.** Every commit on the repo's default branch with a commit time inside the race window is scored and moves the car.
4. **Watch it live.** The projector view shows the track, an F1-style timing tower, AI commentary and a QR code to join.
5. **Chequered flag.** When time is up, the race freezes into a results page with a podium, the best moments, stats and a shareable image card.

## Scoring

Commits are classified by **fixed rules in code**, so the race is fair and explainable. The AI only writes the commentary.

| Commit | On track | Points |
|---|---|---|
| Feature (`feat`, `add`, `implement`, `create`, or mostly new code) | ⚡ DRS boost | +10 |
| Refactor / rename / style / cleanup, or only config files changed | 🛞 Tyre change | +5 |
| Anything else | 🏁 Lap | +4 |
| Bug fix (`fix`, `bug`, `hotfix`) | 🔧 Pit stop | +3 |
| `wip` / `temp` / `hack` / `todo` | 🟨 Track limits | +2 |
| Revert | 💥 Spin | −5 |

When a message matches more than one rule, the first match wins in this order: revert, fix, wip, feature, refactor.

**Fan boost:** while a race is live, anyone can tap to cheer a car (+0.2 per tap, max 1 tap/sec per device). Fan points are capped at 10% of a car's code points (a car with 0 code points gets none), so code always decides the race.

## Features

- 🏁 **Multi-race:** anyone can host a race for a hackathon, hack night or team sprint
- 📺 **Projector view:** track, timing tower, live commentary ticker, race clock and join QR
- 🎙️ **AI race commentary:** one batched Gemini call per race per tick, retried once, with a template fallback so the race never stalls
- 🏆 **Results pages:** podium, top moments, race stats, Open Graph share cards
- 🪧 **Trackside branding:** custom title banner and sponsor boards per race
- 🛡️ **Organiser controls:** end a race early, remove a car, or edit the banner and sponsors, using a private admin link

## Tech stack

- **Next.js** (App Router, TypeScript, Tailwind), deployed on **Vercel**
- **Supabase:** Postgres, Realtime (live timing tower and commentary), Row Level Security, Storage (sponsor logos)
- **GitHub REST API:** reads public commits inside each race window
- **Gemini API:** race commentary

### Architecture

```
Browser (join / live / results)
   │  every 10s while a race is live (30s otherwise)
   ▼
/api/tick ──► GitHub API: new commits per car (race window only)
   │      ──► rule-based classifier → points
   │      ──► Gemini: one batched call per race → commentary (retry once, then fallback templates)
   ▼
Supabase Postgres (races, cars, race_events, fan_boosts)
   │  Realtime
   ▼
Every open screen updates live (new events revealed ~1s apart)
```

- Ticks are **idempotent** (`unique(car_id, sha)`), so overlapping ticks never double-count.
- All writes go through the server with the service role. Clients only read, through RLS.
- Organiser keys and rate-limit IPs are stored **hashed**.
- Each car is polled at most every 8–60s (scaled by grid size) to stay inside GitHub's rate limit.
- Limits: 50 cars per race, races of 10–240 minutes, 5 races per IP per hour, sponsor logos PNG/JPG/WebP up to 300 KB (SVG rejected).

## Run it locally

```bash
git clone https://github.com/cedricren123/pit-wall.git
cd pit-wall
npm install
cp .env.example .env.local   # then fill in the values below
npm run dev
```

Environment variables:

| Variable | What it is |
|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | Supabase project URL |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Supabase anon / publishable key |
| `SUPABASE_SERVICE_ROLE_KEY` | Supabase service role key (server only) |
| `GITHUB_TOKEN` | Fine-grained token, public repos read-only |
| `GEMINI_API_KEY` | Google AI Studio key |
| `GEMINI_MODEL` | Optional, defaults to `gemini-flash-latest` |
| `NEXT_PUBLIC_SITE_URL` | Optional public URL for share links, QR codes and OG cards; falls back to the request host |

Database migrations are in `supabase/migrations/`. Apply them with `supabase link --project-ref <your-ref>` then `supabase db push`. They create the full schema (tables, RLS, Realtime, the `sponsor-logos` bucket) and seed the original London race.

## The story

Pit Wall started at Supabase Builder Day London: 90 minutes, solo, from scratch. It began as a football commentary app and became an F1 race mid-build. On the night, **6 builders raced 27 commits**. The day after, it became a multi-race product so any event can run its own race.

---

Built by [Cedric Renard](https://github.com/cedricren123)
