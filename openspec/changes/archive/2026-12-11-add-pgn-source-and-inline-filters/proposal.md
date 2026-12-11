## Why

The owner asked for the Scout form to match a reference layout: filters always visible (time
control tiles, period, game limit, rated only), source tiles closer to square, and a PGN file as a
third source next to Chess.com and Lichess.

## What Changes

- `ScoutFiltersInline`: time-control tiles with Lucide icons (several can be on), period and game
  limit as segmented rows, "Rated games only". The report keeps the fuller `ScoutFiltersPanel`
  (game type, custom dates). Scout button bottom right.
- Source tiles in three columns, near square (square on phones, 8:5 from `sm`).
- PGN source (Scout and Mistake review): pick or drop a file (up to 5 MB) or paste PGN, then pick
  the player in it (most games first). Every finished game of that player is used; online filters
  do not apply to the file. It is pooled with any online accounts. New `lib/chess/pgnGames.ts`
  (`gamesFromPgnText`, `playersInGames`, `pgnSample`) and `fetchAndIndexSources`; a sample's
  `SavedOpponent.source = 'pgn'` keeps the file's player out of re-downloads and recent searches.
- Recent searches list each account once (older entries differed only by cadence).

## Impact

No storage, API or dependency change. A PGN's platform label is taken from its Site / Link tag;
games from elsewhere are labelled Lichess (label only).
