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

### Requirement: First-move repertoire arrow names the position it reaches
On the starting position, when the repertoire has a single first move, its arrow badge SHALL show the ECO opening name of the position that move reaches, or the percentage when that name does not fit the badge. The badge SHALL NOT show the repertoire's name.

#### Scenario: Vienna repertoire on move one
- **WHEN** a white repertoire named "Vienna Game" starts with 1.e4 and the board is at the starting position
- **THEN** the arrow on e2-e4 reads "King's Pawn Game", not "Vienna Game"
