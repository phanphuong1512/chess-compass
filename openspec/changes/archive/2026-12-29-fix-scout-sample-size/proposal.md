## Why

Scouting a player over the last two years returned only 70-100 games. Scout had an
"Up to 100 / 300 / 1000 games" picker defaulting to 100, applied after the period filter on both
platforms, so the period never decided the sample. Lichess counted the 100 before dropping
unfinished and variant games, which is why the report showed 70-100. Chess.com also chose its
monthly archives by count (the last N months the player was active) instead of by date, capped
the window at 24 months, and silently skipped any month that failed or was rate-limited.

## What Changes

- The game limit gets an **All** option (every game in the period, up to a 5,000-game safety
  cap), which is the default; 100, 500 and 2,000 remain. The choice is remembered and can also be
  changed from the filters of a loaded report.
- When a limit cut the period short, the report says so ("Only the newest N games of the period").
- Chess.com: archives are picked by the date window, newest first, with no 24-month cap; the
  download stops once the limit is reached; a month that is rate-limited or fails is retried with
  backoff and, if it still fails, the scout stops with an error naming the month instead of
  returning a silently incomplete sample.
- Lichess: with All, no `max` beyond the safety cap is sent; the export is read as a stream so
  the page shows "Downloaded N games…" while it arrives (Lichess sends about 15-30 games a second).
- Period presets gain 1 year and 2 years.

## Impact

- `lib/api/chesscom.ts`, `lib/api/lichess.ts`, `lib/chess/opponentScout.ts`, `lib/chess/scoutFilters.ts`,
  `components/study/ScoutView.tsx`, `components/study/ScoutFiltersPanel.tsx`
- Other callers of `fetchChessComGames` keep their behaviour (last N active months), but a month
  that never loads now raises an error instead of being skipped.
- New test `lib/api/__tests__/gameFetching.test.ts`. No dependency or schema change.
