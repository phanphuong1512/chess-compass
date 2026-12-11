## Why
The owner asked for a hover card on graph moves (estimated probability, Stockfish evaluation with a move-quality icon)
and a right-click menu (Copy position, Delete moves), and then to drop the two old delete buttons (beside Reset and in the dock bar).

## What Changes
- Dock graph: hovering a move shows the move, its chance of being reached (repertoire coverage walk) and the Lichess cloud eval
  after it, with a quality icon from the mover's lost win chance against the best line before it.
- Right-click on a move: Copy position (full FEN to the clipboard) and Delete moves (with a confirm click).
- Removed: the hover × on graph pills, the "Delete <move>" button beside Reset, and the Delete button in the dock bar.

## Impact
`lib/chess/graphMoveInfo.ts` (+ test), `components/study/GraphMoveCard.tsx`, `InlineStudyDock.tsx`, `StudyWorkspace.tsx`, `lib/i18n/vi.ts`.
