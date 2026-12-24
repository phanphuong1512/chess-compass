## Why

Owner (2026-12-24): after a Queen's Gambit line an arrow d4-c5 looked like an illegal knight move (it was the queen, after
a recapture that was not drawn), a rook arrow ran through a knight, nothing was circled, and the plan showed positions
many moves later instead of growing out of the one just reached.

## What Changes

- An arrow is drawn only when its piece stands there and can play it on the position shown.
- Three moves a side instead of six; the engine is asked what the learner would play when its lines are all exchanges.
- Without an outpost, holes the learner's pieces reach, else the most disputed central square, are circled.

## Impact

lib/chess/linePlan.ts, components/study/LessonSession.tsx; spec repertoire-lessons. No schema change.
