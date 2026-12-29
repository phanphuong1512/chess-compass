## ADDED Requirements

### Requirement: Legal moves are shown on click and on drag
Every interactive board SHALL show the legal destinations of a piece as dots, and capturable pieces with a ring, both when the piece is clicked and while it is dragged.

#### Scenario: Click a piece
- **WHEN** the user clicks the e2 pawn in the starting position
- **THEN** e3 and e4 show a dot and the pawn's square is tinted as selected

#### Scenario: Drag a piece
- **WHEN** the user starts dragging the d7 pawn after 1.e4
- **THEN** d6 and d5 show a dot while the drag lasts

### Requirement: Coordinates sit inside the board
Boards with coordinates SHALL draw rank digits in the top-right corner of the right-hand file and lower-case file letters in the bottom-left corner of the bottom rank, sized relative to the board, each in the colour of the opposite square shade.

#### Scenario: Flipped board
- **WHEN** the board is seen from Black
- **THEN** the digits run 1 at the top to 8 at the bottom along the a-file, the letters run h to a along rank 8, and each label stays readable on its square

### Requirement: Moves make a wooden knock
The board SHALL play a short wooden knock for a move and a double knock for a capture, for the user's own moves and for moves the page plays, and SHALL NOT play synthesised beeps.

#### Scenario: Opponent reply
- **WHEN** the page advances the position by one move and passes that move as the last move
- **THEN** the board plays the move knock, or the capture knock when one piece left the board

#### Scenario: Muted review
- **WHEN** sound is turned off in Game Review
- **THEN** its boards play no sound

### Requirement: Refused moves snap back
While a board stays interactive and the page keeps the same position, the board SHALL return a moved piece to its square; when the page turns the board off without changing the position, the user's move SHALL stay on screen.

#### Scenario: Wrong answer in Mistake Review
- **WHEN** the user plays a move that is not the answer and the exercise stays open
- **THEN** the piece returns and the played squares are marked wrong
