## Why
The owner asked for move annotations like the reference: a move chip with a round "+" that opens an "Add annotation" menu (Book, Brilliant, Perfect, Best, Mistake, Miss, Blunder, See more), and the mark shown next to the move in the move list.

## What Changes
- `MoveAnnotation` gains an optional `mark` (the game-review classification names). Stored inside the existing annotation JSON, so no server or schema change.
- Comments tab: move chip (number, figurine SAN, mark, comment icon) with a "+" that opens the menu; picking the current mark clears it.
- Reading move list: mark icon and the comment text (truncated) after the move.
