## Why

With several repertoire arrows on the board, labels carrying the full opening name covered each other
and the pieces (owner screenshot: "Advance Variation" under "Exchange Variation · 20%").

## What Changes

- With two or more labelled arrows, each label shows only its value (e.g. "40%").
- Moving the mouse near a label brings it to the front, highlights it and shows the full name; the
  other labels dim. A lone label still shows its full name.
- Labels that would overlap are pushed apart.

## Impact

- `lib/chess/arrowBadgeLayout.ts` (new, with test), `components/study/ChessBoard.tsx`
