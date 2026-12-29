## Why

The app is in production, and an audit found numbers that looked like data but were made up:

- **Leaderboard**: a fixed list of fake players (`PEER_PLAYERS`) around the user.
- **Achievements**: unlock rules and XP that did not match what the user had done.
- **Puzzles**: a handmade list with a fake rating, and the daily puzzle treated the opponent's
  setup move as the solution.
- **Engine**: when Stockfish failed, a 2-ply material count was returned and labelled
  `local-stockfish`; review defaulted missing evals to +0.19; deviations were graded by a static
  evaluation; game review showed a "Performance rating" from an invented accuracy curve.
- **Opening data**: ECO edges carried invented win/draw/loss counts, rating-bracket adjustments
  were made up, and the move table showed 38/30/32 % results for moves with no games.
- **Builder**: "Probability" came from a sharpness/eval formula, "Coverage" had 30 % and 50 %
  floors, move quality defaulted to best/good without an eval, and the heatmap and candidate list
  used a static evaluation as if it were the engine.
- Sidebar defaults (122/200 positions), a 50-card cap and a hardcoded `cpFromSide: 120`.

## What Changes

- **Leaderboard** (D1, migration `0002_leaderboard.sql`): every signed-in user is listed under a
  public name, random at sign-in and editable in the account menu (unique, case-insensitive);
  weekly XP is computed on the server from `study_review_logs` (10 XP per review, at most 3
  counted per card per UTC day, week starts Monday 00:00 UTC, future-dated logs ignored); level
  per 1,000 XP; streak of consecutive review days. No emails, Google names, pictures or ids are shown.
- **Achievements**: unlock rules and XP that did not match what the user had done.
- **Puzzles**: a handmade list with a fake rating, and the daily puzzle treated the opponent's
  setup move as the solution.
- **Engine**: when Stockfish failed, a 2-ply material count was returned and labelled
  `local-stockfish`; review defaulted missing evals to +0.19; deviations were graded by a static
  evaluation; game review showed a "Performance rating" from an invented accuracy curve.
- **Opening data**: ECO edges carried invented win/draw/loss counts, rating-bracket adjustments
  were made up, and the move table showed 38/30/32 % results for moves with no games.
- **Builder**: "Probability" came from a sharpness/eval formula, "Coverage" had 30 % and 50 %
  floors, move quality defaulted to best/good without an eval, and the heatmap and candidate list
  used a static evaluation as if it were the engine.
- Sidebar defaults (122/200 positions), a 50-card cap and a hardcoded `cpFromSide: 120`.

## What Changes

- **Leaderboard** (D1, migration `0002_leaderboard.sql`): every signed-in user is listed under
  their Google display name (the owner chose this over an opt-in public name, so the
  `leaderboard_name` column from 0002 is unused); weekly XP
  is computed on the server from `study_review_logs` (10 XP per review, at most 3 counted per card
  per UTC day, week starts Monday 00:00 UTC, future-dated logs ignored); level per 1,000 XP;
  streak of consecutive review days. No emails, pictures or ids are shown.
- **Achievements** are derived from the user's own data with the date each was earned.
- **Puzzles** come from the Lichess puzzle API (daily and by theme); the whole solution line is
  played with the opponent's replies, any mate is accepted on a mating move, stats are local.
- **Engine**: no fallback evaluation. When Stockfish is unavailable the caller gets an error and
  the UI shows no number. Deviations are graded by Stockfish on the positions before and after,
  or left ungraded. The review shows the ratings recorded in the game instead of an estimate.
- **Opening book**: `public/data/opening-book.json` is built by `scripts/build-opening-book.ts`
  from the Lichess Masters database (positions with at least 400 games, up to ply 24). ECO and
  named lines give names only.
- **Builder**: "Prob." is the move's share of games at the chosen rating; "Cov." is the share of
  the next opponent replies (by games) you have prepared, "—" without data; quality icons only
  when Stockfish analysed the move; the heatmap only shows engine scores (and immediate mates).
- Sidebar and workspace show real counts; `lib/chess/eval.ts` (static evaluation) is deleted.

## Impact

- New: `lib/progress/xp.ts`, `lib/progress/achievements.ts`, `lib/db/leaderboardRepository.ts`,
  `app/api/leaderboard/route.ts`, `lib/chess/puzzles.ts`, `lib/api/lichessPuzzles.ts`,
  `app/api/puzzles/next/route.ts`, `components/study/useOpeningBook.ts`,
  `scripts/build-opening-book.ts`, `public/data/opening-book.json`, `migrations/0002_leaderboard.sql`.
- Changed: leaderboard, achievements, puzzles, explorer, builder, game review, deviations, stockfish.
- **Deploy**: the owner must apply migration `0002_leaderboard.sql` to the remote D1 database.
- No new dependency.
