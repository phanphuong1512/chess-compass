## Why

Blunder Review showed hard-coded starter positions and, for stored reviews, mistakes from both players, so users could not tell whose moves they were drilling. Scout fetched one time control at a time with no period or rated/casual choice, asked for Hunter/Self-analysis before any games were loaded, and laid the dossier out as a long list of cards rather than the report order users asked for.

## What Changes

- Rename Blunder Review to **Mistake review**. The user enters the account (platform + username) to review; the screen downloads that account's games and drills only the moves that account played. Hard-coded starter drills are removed. Best moves come from Lichess analysis or the engine, on demand.
- Scout gets a **filters panel**: time controls (Bullet, Blitz, Rapid, Classical, Daily, all on by default), game type (All by default, Rated, Casual), period (1, 3, 6 months or all; 6 months by default) and a custom date range, with Reset and Apply. The Lichess request carries the filters; everything is filtered again in the browser.
- The Hunter mode / Self-analysis choice moves out of the search form into vertical tabs beside the report, shown once games are loaded.
- The Scout report is rebuilt in this order: player card + predictability, mode section (leaks, strengths, openings by family), plan, frequent rivals, head to head (each rival opens a detail view), psychology radar + recent games, time management, mistakes, gambits & traps, endgames by material class, repertoire explorer (openings, structures, prep lines, opening errors). Everything stays free and ungated.
- `ImportedGame` gains an optional `rated` flag (Chess.com and Lichess both report it). `fetchLichessGames` accepts several speeds, rated/casual/any and a since/until window; its default stays rated-only for other callers.

## Capabilities

### New Capabilities
- `mistake-review`: drilling one account's own mistakes from its downloaded games.

### Modified Capabilities
- `opponent-dossier`: filters, mode choice after loading, report layout, endgame classes, rival detail.

## Impact

- New: `lib/chess/scoutFilters.ts`, `lib/chess/mistakes.ts`, `lib/chess/dossier/report.ts` (all with tests), `components/study/MistakeReviewView.tsx`, `ScoutFiltersPanel.tsx`, `ScoutReport.tsx`, `ScoutReportSections.tsx`.
- Changed: `ScoutView.tsx`, `lib/chess/opponentScout.ts`, `lib/api/lichess.ts`, `lib/api/chesscom.ts`, `types/chess.ts` (additive optional field), sidebar label and page title.
- Removed: `components/study/BlunderReviewView.tsx`.
- No dependency, schema or server change.
