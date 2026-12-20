## Why

Endgame lessons today are a fixed position with a sentence, an arrow and "Next step" (screenshot from the
owner, 2026-12-20: "Bước 1/3", Rh1–h5 arrow). Nothing moves, so the learner reads the technique but never
plays it. The owner wants lessons like Lichess interactive studies (example: mate with knight and bishop):
a list of sections, a board drawn on with coloured arrows and squares, an explanation per move, and the
learner playing the arrowed move to go on, so they understand the technique and not only its result.

## What Changes

- **Interactive steps.** A lesson step may name the move the learner must play (`expect`) and the
  opponent's reply (`reply`). The board is live on such a step: playing the arrowed move advances the
  lesson, the reply is played for the other side, and the next step's text and drawings appear. A step
  without `expect` keeps the "Next step" button. Each step's position follows from the previous moves,
  so a lesson is a short played line, not a set of unrelated diagrams.
- **Drawings.** Arrows and square marks in four colours with fixed meaning: green = the plan / good move,
  blue = a piece's route, red = danger / squares the enemy king must not reach, yellow = key square.
  Squares can be tinted (e.g. the "triangle" a king is confined to) as well as circled.
- **Wrong moves.** A move other than `expect` is taken back with the Wrong badge from
  add-line-move-feedback; a step may also list accepted alternatives (`accept`) with their own comment
  ("Also fine: it keeps the box, but slower").
- **Sections.** A lesson becomes a list of sections shown on the left, as in the reference: theory
  sections (step through) and exercise sections ("Exercise: restrict the king to the first triangle",
  "Checkmate the engine"), where the learner plays from a position against tablebase defence with the
  existing drill engine and a goal (reach a position class, or mate). Finished sections get a tick;
  progress is stored with the existing endgame progress.
- **First course: mate with knight and bishop** (the reference), written by us: the corner rule, the
  three-triangle (Deletang) method, mating net, then three exercises against the tablebase, including
  the "wrong corner" start. Text in English and Vietnamese.
- **Existing 88 endgame lessons**: every step whose arrow is a single legal move for the side to play
  gets `expect` filled automatically by a script, and is checked by the tablebase so the move keeps the
  result. Steps whose arrows are plans, not moves, stay "Next step".

## Impact

- `lib/endgame/catalog.ts` (lesson model), new `lib/lesson/` (step engine, pure + tests),
  `components/study/EndgameView.tsx` (lesson panel, section list), `ChessBoard` (square tints, arrow colours),
  `scripts/endgame/verify.ts` (checks `expect` / `reply` / `accept` keep the goal).
- Depends on add-line-move-feedback for the Wrong / Alternative badges.
- No schema change: section ticks reuse the endgame progress store (local + existing sync).
- Out of scope: opening lessons with this format (LessonSession already follows arrows), a lesson editor
  for users, and voice / video.
