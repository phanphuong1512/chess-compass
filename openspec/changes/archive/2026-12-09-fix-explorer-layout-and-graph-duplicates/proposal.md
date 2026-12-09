## Why

The opening explorer was taller than a laptop screen: a 34rem board, a two-line page header, a database table with 8 tall rows and two stacked panels (your lines, library courses) below it. Users had to scroll up and down to go from the board to the data. Separately, the repertoire Graph (study dock and graph view) showed the same move twice under one position (for example two `4. g3` boxes after `3... Nf6`, each with two `4... Be7`), because those views read the raw edge list instead of the deduplicated DAG. The `repertoire-dag` spec already says a doubled move is one move, so the code was wrong, not the spec.

## What Changes

- Explorer fits one screen on desktop: compact one-line header, board column sized from the viewport height (`min(34rem, 100dvh - 15.5rem)`), tighter database rows with 6 shown before "Show more", the FEN hint moved into a tooltip, and "Your lines" and "Library courses" merged into one tabbed panel. On large screens the data column is one screen tall and only the lines panel scrolls inside itself. Mobile keeps the stacked layout.
- New `dedupeEdges()` in `lib/chess/dag.ts` (one move per repertoire, position and SAN; first copy wins). Applied when the graph is loaded from D1 (`app/page.tsx`) and in both graph views (`InlineStudyDock.tsx`, `RepertoireGraph.tsx`).

Out of scope: removing duplicate rows already stored in D1 (they are now harmless on the client; a cleanup would need a migration and an ADR), and changing what the explorer shows.

## Capabilities

### Modified Capabilities
- `opening-explorer`: one-screen layout, lines and courses as tabs.
- `repertoire-dag`: graph views also ignore doubled moves.

## Impact

- Changed: `components/study/ExplorerView.tsx`, `components/study/InlineStudyDock.tsx`, `components/study/RepertoireGraph.tsx`, `app/page.tsx` (hot file: one import and one line at graph load), `lib/chess/dag.ts`.
- New test: `lib/chess/__tests__/dedupeEdges.test.ts`.
- No dependency, Dexie, D1 or API change. Not touched: `types/chess.ts`, `migrations/`, `lib/db/index.ts`, `package.json`.
