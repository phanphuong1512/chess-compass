## Why

The Explorer tab showed engine lines and a database table for whatever position the
repertoire board happened to be on, with no board of its own. You could not explore
freely, and it said nothing about your own lines or how well you know them.

## What Changes

- A dedicated explorer page with its own board, eval bar, move list, navigation
  (buttons and arrow keys), flip, and a FEN field to load or copy a position. Exploring
  never edits a repertoire.
- "My White / My Black" picks which of your repertoires are compared.
- "Moves here" merges your repertoire moves (lines per move, which repertoires) with the
  Masters or Lichess players database (share, games, White/draw/Black). Board arrows show
  your moves in blue and other popular moves in grey.
- "Your lines" lists the lines through the position by repertoire, with review status, or
  shows them as a coverage ring chart coloured by how well they are known: never missed,
  missed but passed 60%+, passed under 60%, not learned. Hovering a branch shows lines,
  positions learned, pass rate, reviews and misses; clicking plays it.
- "Library courses on this position" lists courses that reach it and their next moves.
- Fix: the default repertoires were seeded twice in development, storing every move twice
  and multiplying line counts. Seeding now runs once and the DAG ignores duplicate moves.

## Capabilities

### New Capabilities
- `opening-explorer`: the explorer page.

### Modified Capabilities
- `repertoire-dag`: duplicate stored moves are ignored.

## Impact

- New: `lib/chess/explorer.ts` (tested), `lib/chess/libraryCourses.ts` (course data moved
  out of `LibraryView`), `components/study/ExplorerView.tsx`, `LineSunburst.tsx`,
  `useOpeningDatabase.ts`.
- Changed: `app/page.tsx` (explorer tab, engine no longer runs for it), `lib/chess/dag.ts`,
  `lib/chess/seed.ts`, `components/study/ChessBoard.tsx` (grey arrow brush), `LibraryView.tsx`.
- No schema or API change.
