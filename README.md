# PIT WALL — your code is racing

Everyone in the room pastes their public GitHub repo. Each repo becomes a car in one shared live race.
Every commit pushed since the race start moves that car forward, with live AI F1 commentary.

- `/` — join the grid, see your position, live timing
- `/live` — projector view: track, timing tower, commentary ticker, lap clock, QR code

## Scoring
| Commit | Event | Points |
|---|---|---|
| add / feat / implement / create, or additions > 3× deletions | DRS | +10 |
| refactor / rename / style, or config-only | New tyres | +5 |
| fix / bug / hotfix | Pit stop | +3 |
| wip / temp / hack / todo | Track limits | +2 |
| revert | Spin | −5 |
| anything else | Lap | +4 |

Built with Next.js, Supabase (Postgres + Realtime), Gemini, and Vercel for #SupabaseBuilderDay.
