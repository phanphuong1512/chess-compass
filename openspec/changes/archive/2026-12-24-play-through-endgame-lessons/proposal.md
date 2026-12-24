# Play-through endgame lessons

## Why
The owner found the endgame lessons vague, and the user could not move a piece during them: a few general sentences
beside a still board, then straight into the drill.

## What changes
- All 88 positions get a lesson played on the board: goal, move, reason, reply, next step, then the drill.
- One shared screen (`GuidedPlay`) and script format (`lib/lessons/guided.ts`), to be reused by tactics and pawn structures.
- Lesson texts live beside their moves in English and Vietnamese (`lib/endgame/guides/`), not in the UI dictionary.
- `scripts/endgame/verify.ts` checks every lesson move against the tablebase.

## Impact
- Specs: `endgame-training`. No schema or API change; drill progress is untouched.
