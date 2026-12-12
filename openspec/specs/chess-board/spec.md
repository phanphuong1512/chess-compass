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
