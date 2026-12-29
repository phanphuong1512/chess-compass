## Why

In Learn, a line was played once with arrows and the lesson moved straight to the next line, and
new moves were rated Good just for following the arrow. Following an arrow does not show the move
was remembered. The owner asked for an immediate review of each line before the next one.

## What Changes

- Learn plays each line twice: first guided by arrows, then at once from memory without arrows.
- Only the recall pass grades, with the Review rules (first try Good, after a hint Hard, wrong
  Again); moves missed in it are replayed before the line counts as done.
- The guided pass no longer grades or counts accuracy; the line progress bar covers both passes.

## Impact

- `components/study/LessonSession.tsx`, `lib/chess/lesson.ts` (`gradingMode`), lesson test.
- Supersedes the Learn grading sentence of `add-chapter-lessons` (noted in its tasks.md).
- No schema, API or dependency change.

Also fixed while testing: "Line complete" was shown twice (side effects inside a state updater,
which React may run twice), and each repertoire card's progress bar filled completely because it
left the unstudied positions out of the total.
