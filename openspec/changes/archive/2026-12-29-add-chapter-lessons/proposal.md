## Why

A repertoire opened to a flat list of lines and a trainer that only said "your move". Course
sites (ChessAtlas, Chessbook) organise a repertoire into chapters and sub-variations, each with
its own progress and a Review / Learn button, and teach new lines as a guided lesson: an arrow
for the next move and the idea behind it, the opponent's replies played for you, and the moves
you got wrong replayed before the line counts as done. The owner asked for that flow, with one
board behaviour (drag or click a piece to see its legal squares) across the project.

## What Changes

- **Chapters and sub-variations** (`lib/chess/chapterTree.ts`, `components/study/ChapterBrowser.tsx`):
  a repertoire's lines are grouped into chapters named at the variation level of the opening
  ("Najdorf Variation"); inside a chapter every branch point starts a nested sub-variation,
  named by the deeper opening name when there is one ("English Attack"). Chapters and
  sub-variations show a mini board, moves, learned/total and a status, and one action:
  Review when moves are due, else Learn when moves are new, else Practice.
- **Guided lessons** (`lib/chess/lesson.ts`, `components/study/LessonSession.tsx`) replace the old
  trainer for Learn, Review and Practice. A coach feed shows an intro, each opponent move with its
  comment or opening name, and each of your moves with its idea. Learn shows a yellow arrow for
  your next move; Review and Practice show none unless you ask for a hint. Wrong moves snap back,
  are graded Again, and come back at the end of the line until played correctly.
- SRS grading per move: wrong first try → Again; hinted in review → Hard; clean → Good, only for
  cards the session should schedule (new cards in Learn, due or new cards in Review). Practice
  never changes the schedule. A move reached twice in a session is graded once.
- The two line graphs (the compact one under the board and the full Graph view) share one pill and
  edge style (`components/study/GraphMovePill.tsx`): light pills for White's moves, dark pills for
  Black's, ink for the current move, an ink outline for the selected line, one status dot set.
- `components/study/TrainingSession.tsx` is removed; nothing else used it.

## Impact

New: `lib/chess/chapterTree.ts`, `lib/chess/lesson.ts` (+ tests), `components/study/ChapterBrowser.tsx`,
`components/study/LessonSession.tsx`, `components/study/GraphMovePill.tsx`.
Changed: `components/study/RepertoireDetail.tsx`, `components/study/StudyWorkspace.tsx`,
`components/study/InlineStudyDock.tsx`, `components/study/RepertoireGraph.tsx`, `app/globals.css`
(move pill tokens). Removed: `components/study/TrainingSession.tsx`. No schema change, no new dependency.
