## Why

The owner reported three things: the Explorer and Puzzles pages scrolled a little although
they are meant to fit one screen; the Puzzles page looked poor; and boards sat in a rounded
frame that showed a gap at the right and bottom edges. The gap comes from chessground,
which draws the board at a whole multiple of 8 device pixels, so a frame of any other width
leaves a strip. The owner also asked for a resize handle at the bottom-right corner of every board.

## What Changes

- `lib/chess/boardSize.ts`: board size snapped to chessground's grid, clamped to the room
  available, with the user's chosen size; tested.
- `ChessBoard` measures its room, renders at the snapped size (no gap inside the frame),
  can keep itself inside the window (`fitViewport`), and has a bottom-right resize handle
  (drag, arrow keys, double-click to reset). The chosen size is stored per page.
- Call sites drop their own square frames; thumbnails and the engine preview opt out of resizing.
- Explorer and Puzzles fit 1280×720 and larger screens without scrolling.
- Puzzles redesigned: board as the main element, one side panel as tall as the board with the
  rating and themes, a clear prompt or feedback, progress per move, the line as a scoresheet,
  actions, session stats and the theme choice.
- Explorer: "{n} of your White/Black lines pass here" translated.

## Impact

`components/study/ChessBoard.tsx`, `PuzzlesView.tsx`, `ExplorerView.tsx`, `EndgameView.tsx`,
`StudyWorkspace.tsx`, `GameReviewModal.tsx`, `LiveEngineBar.tsx`, `MistakeReviewView.tsx`,
`ScoutReportSections.tsx`, `lib/i18n/vi.ts`. No dependency added.
