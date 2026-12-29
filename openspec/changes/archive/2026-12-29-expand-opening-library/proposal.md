## Why

The Library held six hand-typed starter courses with 1–4 short lines each (5–10 lines in total
per course), typed from memory, with made-up ratings and an invented author. Real opening-prep
tools (Chessbook and others) ship master-level repertoires: hundreds of lines for sharp openings
like the Najdorf, every reply masters actually play covered to a stated depth, and the ideas
behind the moves. The owner asked for the Library to reach that standard and to be exact.

## What Changes

- Courses are **built from data, not typed**: a build script (`scripts/library/build.ts`) walks
  each course from its root using the Lichess Masters database. On the opponent's turn it keeps
  every reply whose share of master games, times the chance of reaching that position, is above
  the course threshold; on our turn it plays the repertoire move from the course spec, else the
  most-played master move, checked by an engine (a master move more than 0.35 pawns worse than
  the engine's choice is replaced and reported). The engine is a local Stockfish (1 s per
  position, MultiPV 5), with cached Lichess cloud evaluations used where they exist; the Lichess
  cloud-eval API rate-limits a full build. A move masters agree on (≥300 games and ≥60% of the
  position's games) is taken as established theory without an engine check.
- Lines never end in the middle of an exchange: after a capture or check the reply is followed
  for up to four more plies.
- Each course spec holds the repertoire choices and hand-written **idea comments** (plans,
  pawn structures, typical traps) keyed by move path; the build fails on an idea whose path is
  not in the tree, on an illegal move, or on a choice the engine marks as a clear mistake.
- Opponent replies that the engine shows losing ≥0.7 / ≥1.5 pawns get `?!` / `?`.
- **One course per opening system.** Variations of one opening are chapters of one course, not
  separate courses: the Sicilian course holds the Najdorf and the Dragon (a course spec may list
  `systems`, positions where several moves of ours are taught, one chapter each) and every
  anti-Sicilian (Alapin, Closed, Grand Prix, Rossolimo / Moscow, Smith-Morra) as further chapters.
- Lines are grouped into chapters named at the variation level of the ECO/Masters opening names
  ("Sicilian Defense: Najdorf Variation"); deeper names (English Attack, 6.Bg5) are the
  sub-variations inside a chapter. Small transposition chapters share an "Other lines" chapter.
- The generated PGN is loaded on demand, not bundled into every page.
- Library cards show real numbers: lines, positions to learn, depth, master-game coverage,
  chapters; the fake rating and author are removed.
- Explorer course hits count lines (leaves), not chapters.
- Catalogue: Vienna, Italian, Queen's Gambit, Catalan, English (White); Sicilian (Najdorf and
  Dragon), Caro-Kann, King's Indian, Nimzo-Indian (Black). Existing course ids are kept.

## Impact

`scripts/library/*` (new), `lib/chess/library/*` (new, generated), `lib/chess/libraryCourses.ts`,
`lib/chess/explorer.ts`, `components/study/LibraryView.tsx`, `components/study/ExplorerView.tsx`,
`components/study/StudyWorkspace.tsx`. No schema change, no new npm dependency (the script uses
chess.js, `fetch`, and a Stockfish binary on the build machine, e.g. `apt install stockfish`). Network is only needed when rebuilding courses, never at runtime.
