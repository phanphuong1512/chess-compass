# chess-board Specification

## Purpose

How every chessboard in the app is sized and framed: it fills its rounded frame exactly, can be resized from its bottom-right corner, and keeps one-screen pages free of scrolling. Implemented in `components/study/ChessBoard.tsx` and `lib/chess/boardSize.ts`.

## Requirements

### Requirement: Board fills its frame
Every board SHALL be rendered at a size that chessground draws without a remainder, so the rounded frame around it shows no gap at any edge, at any device pixel ratio.

#### Scenario: Odd column width
- **WHEN** a board is placed in a column 517 CSS pixels wide on a 1.5× screen
- **THEN** the board and its frame have the same size, a whole multiple of 8 device pixels

### Requirement: Resizable boards
Every full board SHALL have a resize handle at its bottom-right corner. Dragging it, or using the arrow keys on it, SHALL change the board size within the room available, and double-clicking it SHALL return to the default size. The size SHALL be remembered per page. Thumbnails and the engine move preview are not resizable.

#### Scenario: Size remembered
- **WHEN** the user drags the handle on the Puzzles page to make the board smaller and reloads the page
- **THEN** the board keeps the smaller size

### Requirement: One-screen pages
The Explorer and Puzzles pages SHALL fit a 1280×720 window or larger without scrolling the page, the board shrinking to fit the height.

#### Scenario: Laptop screen
- **WHEN** the Puzzles page is opened at 1366×768
- **THEN** the board, the side panel and their controls are all visible without scrolling

### Requirement: Builder displays toggleable popular and highest-win-rate arrows with percentage badges
The repertoire builder SHALL provide toggles for most popular, highest win-rate, repertoire, and engine arrows, and SHALL render each recommendation arrow's win/score percentage directly on the board.

#### Scenario: Distinct popular and highest-win-rate moves
- **WHEN** a position has multiple candidate moves with sufficient games and the most popular move differs from the highest win-rate move
- **THEN** the board renders both arrows with distinct colours and displays their percentage badges along the arrows

#### Scenario: Popular move is also highest win-rate
- **WHEN** the most popular candidate move also has the highest win rate
- **THEN** the board renders a single combined arrow so arrows do not overlap

### Requirement: Icon-only buttons explain themselves
Every icon-only control SHALL show a short label of its purpose on mouse hover (after a short delay) and on keyboard focus, taken from its aria-label or title, and SHALL NOT show the browser's own title tooltip at the same time.

#### Scenario: Hovering the flip button
- **WHEN** the user rests the mouse on the looped-arrows button beside the board
- **THEN** a label "Flip Board (F)" appears above it

### Requirement: Eval bar label fits the bar
The vertical eval bar's score SHALL stay inside the bar: one decimal below 10 pawns, whole pawns from 10 up, mate as M<n>.

#### Scenario: Small advantage
- **WHEN** the engine scores the position +0.23
- **THEN** the bar shows "+0.2" without spilling past its edges

### Requirement: Resizable workspace panels
The repertoire board screen SHALL let the user drag the borders of the chapters panel, the side panel and the bottom panel to resize them, each border showing a six-dot grip. Sizes SHALL stay within limits, reset on double-click, and be kept on the device.

#### Scenario: Make the bottom panel taller
- **WHEN** the user drags the grip above the bottom panel up by 100px
- **THEN** the panel grows by 100px, the board shrinks to fit, and the size is the same after a reload

### Requirement: Clicks land on the square under the pointer
The board SHALL map every press to the square under the pointer, even after the board moved on the page without a scroll or resize (for example inside a dialog whose height changed).

#### Scenario: Board moved by a growing dialog
- **WHEN** the play view grows after a few moves and the user then clicks a4
- **THEN** a4 is selected, not a5

### Requirement: Repertoire arrows name the opening they lead into
On the study board, an arrow for a repertoire move SHALL show the opening name of the position it reaches when that name adds to the current position's name (only the new part inside a family), followed by a percentage. A move that opens nothing new SHALL show the percentage alone. The repertoire's own name SHALL NOT be shown. Labels SHALL be computed at render time, so existing repertoires need no change.

#### Scenario: Vienna second move
- **WHEN** the board shows 1.e4 e5 in a Vienna repertoire
- **THEN** the Nc3 arrow reads "Vienna Game · 100%", and 1.e4 at the start reads "King's Pawn Game · 100%"

#### Scenario: Named reply inside the family
- **WHEN** the board shows 1.e4 e5 2.Nc3 and the opponent's 2...Nc6 leads to "Vienna Game: Max Lange Defense"
- **THEN** that arrow reads "Max Lange Defense" followed by its frequency

### Requirement: Repertoire arrow percentages
For your own moves the arrow percentage SHALL be the move's share of your repertoire lines, never global popularity; for opponent replies it SHALL be how often the reply is played.

#### Scenario: English repertoire start position
- **WHEN** a White repertoire has 77 lines after 1.c4 and 1 line after 1.e4
- **THEN** the c4 arrow reads "English Opening · 99%" and the e4 arrow "King's Pawn Game · 1%"

### Requirement: Arrow labels do not cover each other
When two or more arrows carry a label, each label SHALL show only its value, and labels that would
overlap SHALL be moved apart. When the mouse is near a label, that label SHALL come to the front,
be highlighted and show the full opening name, while the others dim. A single label SHALL show the
full name.

#### Scenario: Hovering one of three arrows
- **WHEN** the board shows arrows labelled 40%, 24% and 20% and the mouse moves onto the 40% label
- **THEN** it reads "Advance Variation · 40%" on top and the other two labels are dimmed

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
