## ADDED Requirements

### Requirement: Graph move hover card and context menu
Hovering a move in the board's line graph SHALL show the move, its estimated probability of being reached (from game frequencies, "—" when unknown) and the Stockfish cloud evaluation after it with a move-quality icon. Right-clicking a move SHALL open a menu with Copy position, which copies the full FEN after the move, and Delete moves, which removes the move and everything after it after a confirm click.

#### Scenario: Copy a position
- **WHEN** the user right-clicks "4. Nc3" and picks Copy position
- **THEN** the clipboard holds the full FEN after that move, e.g. "r1bqk1nr/pppp1ppp/2n5/2b1p3/4P3/2N2N2/PPPP1PPP/R1BQKB1R w KQkq - 4 4"

#### Scenario: Hover shows the numbers
- **WHEN** the user rests the mouse on "2... Nc6"
- **THEN** a card shows its estimated probability and the evaluation, e.g. "+0.22" with a Best icon
