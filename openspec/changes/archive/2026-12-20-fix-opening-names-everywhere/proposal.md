## Why

After fix-opening-names-by-move-order, chapters and lesson lines kept the Slav name, but other screens
still named a line by the position it ends in, and early transpositions still renamed lines. The owner
found "Queen's Gambit Declined: Orthodox Defense" on a 1.d4 d5 2.c4 c6 line and asked that every
place, including players' existing books, be fixed. An audit of every library course found the same
fault earlier in the line: 15 Caro-Kann lines named "Scandinavian Defense", Scandinavian lines named
"Nimzowitsch Defense", French, Alekhine, Scandinavian, Modern and London lines named "Van Geet
Opening" after 2.Nc3, a Sicilian line named "Modern Defense: Pterodactyl", 1.Nf3 lines named
"Hungarian Opening".

## What Changes

- Openings defined by one first move (English 1.c4, Van Geet 1.Nc3, Hungarian 1.g3, Mieses 1.d3,
  Nimzo-Larsen 1.b3, Bird 1.f4, Polish 1.b4, Grob 1.g4; after 1.e4: Scandinavian 1...d5, Nimzowitsch
  1...Nc6, Caro-Kann 1...c6, French 1...e6, Sicilian 1...c5, Alekhine 1...Nf6) name a line only when
  it began with that move.
- Once a line has played 1...c5, 1...e6, 1...c6, 1...d5 or 1...Nf6 after 1.e4, no other family renames it.
- The board's opening banner, the opening labels on repertoire arrows, the PGN import preview (and
  the repertoire name it suggests), the ECO/Opening headers of PGN export, and the opening family used
  to pick tactics and master games all use the move-order name.
- Library courses re-chaptered with the new rule (scripts/library/rechapter.ts).

Players' data needs no update: chapter and line names are computed from the moves each time a
repertoire is opened, and no stored repertoire name came from a transposed position (checked in D1).

## Impact

- lib/chess/openingPath.ts, pgnParser.ts, dag.ts, repertoireExtras.ts
- components/study/StudyWorkspace.tsx
- lib/chess/library/generated/*, scripts/library/reports/*
