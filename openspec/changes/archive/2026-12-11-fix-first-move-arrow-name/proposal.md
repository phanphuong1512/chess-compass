## Why

On the starting position the repertoire arrow carried the repertoire's own name as its badge, so a
Vienna repertoire labelled 1.e4 "Vienna Game" and an Italian one labelled it "Italian Game". The move
1.e4 is only a King's Pawn Game; the Vienna starts with 1.e4 e5 2.Nc3. Every repertoire whose name is
reached later than move 1 had the same mislabel.

## What Changes

- The first-move badge is the ECO name of the position the repertoire move reaches
  (1.e4 → King's Pawn Game, 1.d4 → Queen's Pawn Game, 1.c4 → English Opening), or 100% when that name
  is longer than the badge allows. The repertoire's name is no longer used.
- Checked the other position labels: chapter and variation titles, the explorer, the opening header
  and the library chapters already name positions from the ECO table, so they need no change.

## Impact

- `lib/chess/builderArrows.ts`, `components/study/StudyWorkspace.tsx`, test in
  `lib/chess/__tests__/builderArrows.test.ts`. No storage, schema or API change.
