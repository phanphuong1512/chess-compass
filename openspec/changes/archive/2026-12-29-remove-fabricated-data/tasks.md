## 1. Progress

- [x] 1.1 Migration `0002_leaderboard.sql` (public name, unique index, review-log index)
- [x] 1.2 `lib/progress/xp.ts` and `lib/db/leaderboardRepository.ts` with tests
- [x] 1.3 `/api/leaderboard` GET/PUT through `withStudyUser`
- [x] 1.4 LeaderboardView without fake peers; every signed-in user listed under a random, editable public name
- [x] 1.5 `lib/progress/achievements.ts` and AchievementsView with earned dates

## 2. Puzzles

- [x] 2.1 Parse Lichess puzzles (`lib/chess/puzzles.ts`) with tests against saved API responses
- [x] 2.2 Daily and themed routes; PuzzlesView plays the whole line

## 3. Engine and review

- [x] 3.1 Remove the static fallback engine (`EngineUnavailableError`); delete `lib/chess/eval.ts`
- [x] 3.2 Game review: no invented default eval, no estimated performance rating
- [x] 3.3 Deviations graded by Stockfish before/after, or ungraded

## 4. Opening data and builder

- [x] 4.1 ECO edges carry names only; real Masters book file and loader
- [x] 4.2 Builder: real play share, measured coverage, no default results or static evals
- [x] 4.3 Heatmap and move quality only from Stockfish
- [x] 4.4 Sidebar/workspace real counts; MistakeReview without hardcoded eval

## 5. Checks

- [x] 5.1 `npm run check`
- [x] 5.2 Browser check of leaderboard, achievements, puzzles, builder at desktop and mobile

## Notes
- 2026-12-09 claude: all tasks done; public/data/opening-book.json follows in a separate commit when the build finishes (until then the offline fallback shows no data); next: owner applies migration 0002 remotely, then archive; open: none
- 2026-12-09 claude: owner asked to apply 0002_leaderboard.sql remotely; applied and verified (column + 2 indexes, no migrations pending); next: archive; open: none
- 2026-12-09 claude: owner asked that Google sign-in alone puts users on the leaderboard; join/leave and public names removed, Google display name shown; `users.leaderboard_name` stays unused (dropping it would need a migration); next: archive; open: none
- 2026-12-09 claude: owner then asked for a random name at sign-in, editable (unique) in the account menu; done with `users.leaderboard_name`, `GET /api/leaderboard?me=1`, `PUT /api/leaderboard`; Google names are not shown; next: archive; open: none
- 2026-12-29 claude: before archiving, the weekly XP rule moved from `progress` to the existing `user-progress` spec; "public random name" and "Achievements reflect the user's data" were dropped, superseded by "Leaderboard identity" and "Achievements from the user's own records". open: none
