## Why

The owner asked (2026-12-24, with a screenshot of an annotated board) that a finished line show many arrows for
the middlegame plans that follow and circles on the key squares. Until now a line ended with "Line complete".

## What Changes

- `lib/chess/linePlan.ts` turns the last position into arrows and circles: both sides' moves from the engine's
  main continuation, plus rule-based ideas from the pawns (breaks, outposts, weak pawns, rook files).
- The lesson draws them and explains the colours; the last line waits for Finish; auto-next waits 6 s, was 1.3 s.
- Fix: the Hedgehog and Sicilian structure plans were written for the wrong side, so White was shown Black's
  plan and the other way round, in the lesson and in the builder's Line concepts card.

## Impact

lib/chess/{linePlan,lineConcepts}.ts, components/study/{LessonSession,LinePlanCard,ChessBoard}.tsx, lib/i18n/vi.ts;
specs repertoire-lessons, line-concepts. No data change.
