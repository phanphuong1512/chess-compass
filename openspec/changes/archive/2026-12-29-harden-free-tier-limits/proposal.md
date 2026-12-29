## Why

Error 1102 (Worker exceeded resource limits) kept appearing after the three perf commits of 15–17/12
(22e1000, 31f66a4, 8e5daf5, written without a change). Cloudflare analytics for the `chess-compass`
Worker and its D1 database (read through the Cloudflare API on 20/12) show why:

| Measure (7–14 days) | Value | Free plan limit |
|---|---|---|
| Worker CPU per request, P50 / P90 / P99 | 16 / 237 / 725 ms | 10 ms |
| Requests ending in `exceededResources` | 74 in 7 days (321 on 12/12) | 0 |
| D1 rows read on 12/12 | 6,088,156 | 5,000,000 a day |
| D1 rows written on 12/12 | 112,439 | 100,000 a day |
| D1 rows read on a quiet day (18/12, 2,239 queries) | 1,440,368 | |

D1's query insights name the cost (7 days, rows read):

1. Leaderboard: four queries that scan **every review log of every player** (2.0 M + 1.4 M + 0.9 M +
   0.6 M rows), rebuilt per colo every 10 minutes and per period.
2. Graph download on every app load: the nodes `UNION` over edges and cards (1.7 M), all edges
   (0.68 M), all cards (0.25 M); the big responses are also the CPU tail (a 20,000-move graph takes
   ~45 ms just to map and serialise).
3. The sidebar's line count: every move of the user on each `/api/usage` call (0.5 M, 1,292 calls).
4. Writes: each inserted move wrote ~4.8 rows (4 indexes), each card ~4 rows; 0009 had added two more
   indexes. Imports of library courses are what crossed 100,000 rows written.

The earlier commits batched D1 calls (fewer subrequests) and isolated SSR, but did not touch these.

## What Changes

- **Leaderboard on daily XP rows**: new table `study_xp_days (user_id, day, counted)`, filled once
  from the logs and kept by an `AFTER INSERT` trigger on `study_review_logs` (same 3-per-card-per-day
  cap). The board reads one row per player per active day, once for all three periods.
- **Graph download only when it changed**: `users.study_rev` is bumped in the same batch as every
  write to moves or cards. The app asks `GET /api/study/moves?rev=N` first and keeps its IndexedDB copy
  when unchanged; its own card reviews keep the number current.
- **Paged download** when it did change: `?part=edges&repertoireId=…&after=` (1,500 moves with their
  positions) and `?part=cards&after=`; nodes are read by id, not through a scan. The one-shot
  `GET /api/study/moves` stays for older clients.
- **Cheaper writes**: migration 0010 drops four indexes no frequent query needs; a learned import
  upserts cards instead of `INSERT OR REPLACE`; batch imports skip reading their rows back; deleting
  moves finds orphaned cards with one `IN` list per 80 positions instead of a subquery per position;
  the "build from games" import is chunked like every other import.
- **No server line count** (`/api/usage`), see unify-free-learning-cap.
- **Workers Logs on** (`observability` in wrangler.jsonc) so each 1102 can be traced to its route.

## Impact

- Migration `0010_free_tier_quota.sql` must be applied remotely by a human before deploy (adds a
  table, a trigger and a column; drops four indexes; no table rebuild).
- User-visible: XP already earned stays when a repertoire or moves are deleted (before, deleting the
  review logs took the XP away). Everything else looks the same; an app load with nothing changed is
  faster, and the first load on a new device makes a few page requests instead of one.
- Not solved here: Next.js + OpenNext costs several ms per request before any app code runs, so the
  P50 can stay near 10 ms. If 1102 still shows in Workers Logs after this, the remaining levers are
  static rendering of the workspace pages (needs the locale out of the root layout) or Workers Paid.
