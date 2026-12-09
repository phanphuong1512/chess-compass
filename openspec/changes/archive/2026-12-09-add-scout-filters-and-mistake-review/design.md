## Context

Scout already downloads games with `fetchAndIndexOpponent` and builds `OpponentDossier` in the browser. Mistake review needs the same download for one account, then per-move evaluations.

## Decisions

- **One fetcher for both screens.** `fetchAndIndexOpponent` takes optional `filters`; it derives the Chess.com archive count and the Lichess query from them, then filters again with `applyFilters` (the platforms do not filter exactly the same way, and Chess.com cannot filter server-side). Without filters it behaves as before.
- **Whose move.** `findPlayerMistakes` reads only plies where the side to move in `beforeFen` is the account's colour in that game. Severity uses the dossier scale (win-chance loss ≥ 15 mistake, ≥ 30 blunder) so Scout and Mistake review agree.
- **Best move.** Lichess analysis carries `best` on judged plies and is kept on `PlyEval.best`. When missing (Chess.com, local scan), the best move is computed for the shown position only, with `evaluateFenWithStockfish` (cloud eval first, then local Stockfish).
- **Games without evaluations** are listed as unanalysed; the user runs an engine pass on 10 at a time, as in Scout.
- **Report numbers** that the dossier did not hold (player card scores, archetype, family table, rival form and streak, psychology radar, clock share by phase, instant moves, gambits, endgame classes, position explorer) live in `lib/chess/dossier/report.ts`, pure and tested. Card scores say how they are derived in a tooltip and show "–" when the games cannot tell.
- **Endgame classes** are read once exchanges settle (first ply after the endgame start not followed by a capture) and grouped into named classes (rook endings, R+B vs R+N, opposite-colour bishops, exchange up/down, piece up/down, …) so a sample gives a handful of rows, not one per game.

## Risks

- Chess.com "All" period is capped at 24 monthly archives; the panel says so.
- Games of unknown rated status only pass the "All" game type.
