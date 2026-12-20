## 1. Logic

- [ ] 1.1 `lib/chess/lineMoveFeedback.ts`: `classifyLineMove` + tests (other line, transposition, course book, wrong)

## 2. Icons and board

- [ ] 2.1 `CorrectIcon`, `AlternativeIcon`, `WrongIcon` in `MoveClassificationIcons.tsx`, same construction as the set
- [ ] 2.2 `ChessBoard` badge switch knows the three kinds

## 3. Session

- [ ] 3.1 `LessonSession`: badge on the destination square; take back alternative / wrong after 900 ms;
      alternative rated Hard; coach text for alternatives (en + vi)
- [ ] 3.2 Browser check at desktop and mobile width

## Notes

- 2026-12-20 claude: proposal written for owner review; no code yet. open: should an alternative still advance the line when the user plays it twice? (proposed: no, always take back)
