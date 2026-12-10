## Context

Chess Compass already has Chessground arrows in `ChessBoard.tsx`, candidate move stats in `ChessbookBuilderPanel` / `chessflareHeuristics.ts`, pawn structure detection in `lib/chess/dossier/pawnStructure.ts`, and `useStockfishLive` in `lib/chess/useStockfishLive.ts`.

## Decisions

### Builder arrows with win% badges
- `lib/chess/builderArrows.ts` selects the most popular move (highest games/probability) and the highest win-rate move (filtering out tiny-sample noise when multiple moves exist), merging them into a single `★` badge arrow when both point to the same move.
- `ChessBoard.tsx` renders an overlay badge positioned at 62% along the `from -> to` vector (accounting for board orientation) so percentages are legible directly on the arrow without modifying Chessground internals.

### Two-tier line concepts (zero AI latency/cost)
- `lib/chess/lineConcepts.ts` checks curated opening-family concepts first (by ECO/name), then falls back to `classifyPawnStructure(fen)` and `chess.js` castling/file heuristics so every custom line gets concrete White/Black attack and defense guidance.

### Mobile Lite + PWA
- `readStoredSettings()` in `useStockfishLive.ts` defaults `enabled` to `false` when `window.innerWidth < 768` and no saved `cc_live_engine_settings` exists.
- `StudyWorkspace.tsx` tracks `isMobile` (`< 768px`) and skips mounting desktop-only `InlineStudyDock` and `StudyChaptersSidebar` on phones.
- `app/manifest.ts` exposes a standalone PWA manifest with `/icon.svg`.
