## Why

The game review began its eval history with a made-up +20 for the start position, and the first
move of a game graded from Lichess server analysis or PGN evals used a separate made-up +15 as
its "before" eval. The two disagreed with each other and neither came from an engine.

## What Changes

- The start position's eval is the engine's eval of it when the engine ran.
- When the review is graded from Lichess server analysis or PGN evals (no engine run), it is the
  +15 that Lichess itself assumes for the start position (`INITIAL_CP` in `lib/chess/lichessModel.ts`),
  so the result matches Lichess's own grading.
- The placeholder "after" eval is documented as never used (every branch sets it or stops).

## Capabilities

### Modified Capabilities
- `game-review`: where the start position's eval comes from.

## Impact

- `lib/chess/gameReview.ts` (new pure `startPositionEvalCp`), test `lib/chess/__tests__/startPositionEval.test.ts`.
- No schema, API or dependency change.
