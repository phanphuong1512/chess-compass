## Why
Owner: on the Twin / bot board, clicking a4 lit up a5. The play view is a centred dialog that grows as moves are added, so the board moves without a scroll or resize event and chessground's cached square bounds go stale. The owner also asked again for a play board with no frame around it.

## What Changes
- ChessBoard re-measures its square bounds on every press, so a click always lands on the square under the pointer.
- The bot / Twin play view is full-screen on the page background (no floating card), and the board may grow to 1100 px.
- The resize handle is a thin corner bracket shown when the pointer is over the board.
