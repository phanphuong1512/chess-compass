# Teach tactics step by step

## Why
The owner found the tactic lessons general, the names inconsistent and "infinite drills" hard to find. Exercises were
solved by one move, so a lucky guess passed them, and they did not get harder.

## What changes
- All 18 topics get a lesson played on the board (`lib/tactics/guides.ts`), checked with Stockfish, with the same
  drawings as the endgame lessons; key squares are now filled in amber.
- The 90 hand-made exercises are replaced by positions from the Lichess puzzle database (CC0): two to four moves for the
  learner, ratings rising inside each topic, and texts written for each position in both languages.
- One naming style, a separate "Unlimited practice" button, and the same button beside "Next topic" at the end.

## Impact
- Specs: new `middlegame-training`, `endgame-training` (key squares). Exercise ids stay, so earlier progress is kept.
