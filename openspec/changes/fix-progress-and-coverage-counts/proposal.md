## Why

The owner found progress bars that did not reflect what had been learned. A second audit of every
progress bar, percentage and count found these logic errors:

- **Coverage** reported 100% when there was no game data at all: positions without data were
  counted as covered. Sidelines were weighted by an invented 0.35, and the builder bar had a 4%
  floor.
- **Positions to learn** counted cards of opponent moves. Every saved move gets a card, but only
  the user's own moves are ever drilled. The sidebar showed 12/734 while the repertoire has 365
  positions, and Achievements counted opponent cards as drill positions.
- **Explorer line status** never reached "learned", because the never-drilled opponent cards had
  to be reviewed too.
- **Statistics**: the win part of the W/D/L bar used the score (wins + half the draws), and the
  carry/drag bars used an arbitrary ×3.2 scale.
- **Dashboard** showed "About N min" from an invented 18 s per card.
- **Auto-fill** said it used "Book & SF 19" but used no engine, and picked a move with no games
  when there was no data.

## What Changes

- Coverage is measured only where game data exists. With no data it shows "—". When only part of
  the games have data, it shows that share, for example "100% (measured on 72% of games)".
  Sidelines are walked for gaps but do not add to the share. Bars have no floor.
- Shared `drillTargets` / `drillCards` / `drillTotal` (in `lib/fsrs/dashboard.ts`) define the
  positions to learn as the repertoire side's own moves. They are used by the sidebar, the
  dashboard, repertoire detail and Achievements.
- `reviewLine` and `buildLineTree` take the repertoire side and count only its cards.
- Statistics bars use wins/games, and the carry/drag bars scale against the largest value shown.
  The time estimate is removed.
- Auto-fill only picks moves with real games and says so.
- The saved Masters book (`public/data/opening-book.json`, 12,059 positions, about 840 KB gzip)
  is committed.

## Impact

- `lib/chess/chessbookBuilder.ts`, `lib/fsrs/dashboard.ts`, `lib/chess/explorer.ts`, and the
  builder, dock, detail, dashboard, sidebar, workspace, statistics, achievements, explorer and
  graph components.
- Tests added in `measuredFigures.test.ts`, `dashboard.test.ts` and `explorer.test.ts`.
- No schema, API or dependency change.
