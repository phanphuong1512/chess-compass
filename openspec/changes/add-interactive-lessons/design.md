## Lesson model

```ts
type Brush = 'green' | 'blue' | 'red' | 'yellow';
interface Shape { arrow?: string /* 'h1h5' */; square?: string; brush: Brush; fill?: boolean /* tint vs circle */ }

interface LessonStep {
  text: string;                 // i18n key
  shapes?: Shape[];
  expect?: string;              // UCI the learner must play; the board is live
  accept?: { move: string; text: string }[];  // other moves that are fine here, taken back with a comment
  reply?: string;               // UCI played for the opponent after `expect`
}

interface LessonSection {
  id: string;
  title: string;
  kind: 'theory' | 'exercise';
  fen: string;                  // start of the section
  steps?: LessonStep[];         // theory
  goal?: Goal | { reach: string[] /* king confined to these squares */ };  // exercise
}
```

`lib/lesson/engine.ts` is a pure reducer: `(state, event) => state` with events `move(uci)`, `next`,
`back`, `restart`. It returns the board FEN, the shapes to draw, the text, and a `feedback` of
`correct | accepted | wrong` for the last move. React only renders it, so every rule has a unit test.

Old lessons (`{ text, squares, arrows }`) are read through an adapter: `arrows` → green arrows,
`squares` → yellow circles. Nothing in the catalog has to change at once.

## Exercises

An exercise section starts the existing endgame drill (`lib/endgame/session.ts`, tablebase defence)
from the section's FEN. A "reach" goal is met when the defending king's legal squares are all inside
the given set (the triangle exercises); a mate goal reuses the current judge. Hints show the next
green arrow from the tablebase's best moves, as the drill does now.

## Board

`ChessBoard` gets `squareTints: { square, brush }[]` (drawn under pieces at 40%) next to the current
circles, and arrow colours map to theme tokens so they read on both board themes. Brush meaning is
shown once in a small legend under the board on the first lesson.

## Layout

Desktop: section list left (like the reference), board centre, step card right with the text, "Your
turn" prompt when `expect` is set, back / next and "Skip to practice". Mobile: section list collapses
into a select above the board; the step card sits under the board.

## Content and checking

`scripts/endgame/verify.ts` already proves each lesson arrow keeps the result through the Lichess
tablebase; it walks `expect` / `reply` / `accept` the same way and fails the build of the catalog if a
move changes the result or is illegal. A small script proposes `expect` for old steps whose single arrow
is a legal move; a human reviews its diff.
