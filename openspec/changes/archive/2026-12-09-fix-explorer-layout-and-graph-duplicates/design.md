## Context

`RepertoireDAG.addEdgeInternal` already drops a second edge with the same repertoire, from-node and SAN. The Graph views build their own tree from `allEdges` (the raw list from D1 plus client merges), so a doubled row in D1 (for example one stored under a differently normalised target FEN) produced a second branch, and every move below it doubled again.

## Decisions

- **Deduplicate at the edge list, not per view.** `dedupeEdges` is a pure function in `lib/chess/dag.ts` with the same key as the DAG (`repertoireId`, `fromNodeId`, `san`), so the DAG and the graph views always agree. It runs once when the graph is loaded and again in each graph view, so edges merged in later can't bring duplicates back.
- **First copy wins.** D1 returns edges ordered by `sort_order`, so the kept copy is the one with the lowest order, the same one the DAG keeps.
- **Explorer height budget.** The board column width is `min(34rem, calc(100dvh - 15.5rem))`: 15.5rem covers the app header, the page header, the navigation row, the move list and the FEN row, so the board and its controls fit at 720px tall and above. The data column is `calc(100dvh - 8.5rem)` tall on `lg` and a flex column: the engine lines and database table keep their size, and the lines/courses panel takes the rest (at least 11rem) and scrolls inside itself. Below `lg` nothing is height-bound and the page scrolls as before.
- Lines and courses share one panel with ARIA tabs (`role="tablist"`/`tab`/`tabpanel`). The list/ring toggle shows only on the lines tab.

## Risks

- A nested scroll area on desktop. It is limited to the lines panel, which is the only part that grows with the repertoire.
- No Dexie version bump and no D1 schema change.
