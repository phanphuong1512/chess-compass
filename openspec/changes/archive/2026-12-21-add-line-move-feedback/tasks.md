## 1. Logic

- [x] 1.1 `lib/chess/lineMoveFeedback.ts`: `classifyLineMove` + tests (other line, transposition, course book, wrong)

## 2. Icons and board

- [x] 2.1 `CorrectIcon`, `AlternativeIcon`, `WrongIcon` in `MoveClassificationIcons.tsx`, same construction as the set
- [x] 2.2 `ChessBoard` badge switch knows the three kinds

## 3. Session

- [x] 3.1 `LessonSession`: badge on the destination square; take back alternative / wrong after 900 ms;
      alternative rated Hard; coach text for alternatives (en + vi)
- [x] 3.2 Browser check at desktop and mobile width

## Notes

- 2026-12-20 claude: proposal written for owner review; no code yet. open: should an alternative still advance the line when the user plays it twice? (proposed: no, always take back)
- 2026-12-21 claude: done; checked Learn in the browser at 1440 and 390 px (check, cross, fork badges; alternative coach text). Defaults taken: an alternative is always taken back; alternatives come from every repertoire's moves at the position (an imported course is already in them, so no separate book lookup); wrong moves are not graded by the engine (owner mentioned it as an option; needs Stockfish per move, left as a follow-up).
