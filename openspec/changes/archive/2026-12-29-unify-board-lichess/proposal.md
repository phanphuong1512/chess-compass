## Why

Boards looked like Lichess but did not behave like it everywhere. The square states (legal-move
dots, selected piece, last move, check) were never styled, because chessground keeps them in its
theme CSS, which the app does not import, so the dots were invisible. Coordinates used
chessground's fixed pixel offsets, so they drifted on small boards, showed upper-case files and
took the wrong colour on a flipped board. Moves played a synthesised beep, and moves the page
made itself (opponent replies, stepping through a game) were silent.

## What Changes

- Style square states as Lichess does: dots, capture rings, selected and last-move tints, check glow.
- Draw coordinates inside the board at a size relative to the board: rank digits top-right of the
  right-hand file, lower-case file letters bottom-left of the bottom rank, coloured against the
  square under them for both board sides.
- Click and drag both select a piece and show its dots on every interactive board.
- A wooden knock replaces the beeps: one for a move, a double knock for a capture, played for the
  user's move and for moves the page plays. The Game Review mute button also mutes the board.
  The Lichess standard sound files are listed as non-free in lila's COPYING.md, so the knock is
  synthesised with Web Audio instead of copied.
- A move the page does not accept snaps back while the board stays interactive; a move that ends
  the exercise (board turned off) stays on screen. The board no longer mutates its own position
  object, and a stable empty arrow list keeps user-drawn arrows across re-renders.
- Mistake Review and Game Review retry no longer beep on right or wrong answers; the board knocks
  and the page shows the result.

## Impact

- `components/study/ChessBoard.tsx`, `lib/chess/audio.ts`, `app/globals.css`,
  `components/study/GameReviewModal.tsx`, `components/study/MistakeReviewView.tsx`
- New test `lib/chess/__tests__/audio.test.ts`. No new dependency, no schema change.
