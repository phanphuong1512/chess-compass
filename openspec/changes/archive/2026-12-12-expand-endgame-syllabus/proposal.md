## Why

The owner asked for the endgame section to follow the syllabus of a well-known endgame
handbook ("100 Endgames You Must Know"). We cannot copy the book's text or its exact
selection, so we follow its chapter outline (basic material balances first, then pawn,
rook and rarer piece endings) with classical theoretical positions and original text.

## What Changes

- Endgames are grouped into 12 chapters in syllabus order. The list has chapter filter chips,
  numbered chapters and numbered positions ("Position n of N").
- 63 new positions (88 in total). Each was chosen by a tablebase search so that exactly one
  or two moves keep the result, and none of them is a capture or mate. Each position has an
  intro and a lesson step with an arrow for the key move, in English and Vietnamese.
- Positions with more than 7 pieces from the book are left out: the tablebase cannot judge them.

## Impact

- `lib/endgame/catalog.ts`, `components/study/EndgameView.tsx`, `lib/i18n/vi.ts`.
- No schema or API change. Progress for existing position ids is kept.
