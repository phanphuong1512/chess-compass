# opening-explorer Specification

## Purpose

Explore any position on a dedicated board and see, side by side, your repertoire moves, how well you know those lines, the Masters or Lichess database, and the library courses that reach it. Implemented in `components/study/ExplorerView.tsx` and `lib/chess/explorer.ts`.

## Requirements

### Requirement: Free exploration on a dedicated board
The system SHALL offer an explorer page with its own board, where the user can play moves, step back and forward with buttons or arrow keys, flip the board and load or copy a FEN, without changing any repertoire.

#### Scenario: Exploring does not edit a repertoire
- **WHEN** the user plays a move on the explorer board that is not in any repertoire
- **THEN** the board shows the new position and no repertoire gains a move

#### Scenario: Load a FEN
- **WHEN** the user pastes a legal FEN and presses Enter
- **THEN** the explorer shows that position; an illegal FEN shows an error and keeps the current position

### Requirement: Your moves and the database side by side
The system SHALL list, for the current position, the user's repertoire moves of the chosen colour with the number of lines and the repertoires that play each, merged with the database moves of the chosen source (Masters or Lichess players) with their share of games, game count and White/draw/Black split.

#### Scenario: Repertoire move missing from the database
- **WHEN** a repertoire move has no database games
- **THEN** it is still listed with its line count and "no games"

### Requirement: Review status of your lines
The system SHALL show the user's lines through the position with a review status per line (never missed, missed but passed 60% or more, passed under 60%, not learned) as a list or as a ring chart, and SHALL show for a branch the number of lines, positions learned, pass rate, reviews and misses, counting each position once.

#### Scenario: Weak branch
- **WHEN** a line's cards have all been reviewed and passed fewer than 60% of reviews
- **THEN** the line and its branch in the ring chart are marked as passed under 60%

### Requirement: Library courses on the position
The system SHALL list the library courses whose lines reach the current position, with the number of lines and the moves they play next. The courses SHALL share one panel with the user's lines, as a second tab, so both are reachable without scrolling the page.

#### Scenario: Course next move
- **WHEN** the user clicks a course's next move
- **THEN** the move is played on the explorer board

#### Scenario: Switch to courses
- **WHEN** the user selects the "Library courses" tab
- **THEN** the panel shows the courses with their line counts in place of the user's lines

### Requirement: Explorer fits one screen on desktop
On screens at least 1024px wide and 720px tall, the system SHALL show the board, its navigation and FEN controls, the engine lines, the database moves and the top of the lines panel without scrolling the page. The board SHALL shrink with the viewport height, and only the lines panel SHALL scroll when the user has more lines than fit. On narrower screens the sections stack and the page scrolls.

#### Scenario: Laptop screen
- **WHEN** the explorer is open at 1440×900 with the engine on
- **THEN** the board, the database moves and the first lines of the user's repertoire are all visible without scrolling the page

#### Scenario: Many lines
- **WHEN** more of the user's lines pass through the position than fit in the panel
- **THEN** the lines panel scrolls inside itself and the board stays in view

### Requirement: My Elo comes from the linked accounts
The builder's "My Elo" SHALL be taken from the accounts linked in Settings, by default preferring
Lichess over Chess.com and the time control with the most games, and SHALL show where it came from.
The picker SHALL list every linked account's Rapid and Blitz ratings; the one the user picks SHALL be
used and remembered. A number typed by the user SHALL replace it until the user picks an account rating again.

#### Scenario: Lichess account linked
- **WHEN** a user with a linked Lichess account rated 1,921 in blitz opens the builder
- **THEN** the picker reads "My Elo (1,921)" with "From Lichess · name · Blitz"

#### Scenario: Pick another account
- **WHEN** the user picks their Chess.com Rapid rating in the picker
- **THEN** that rating is used, shown as "Chess.com · name · Rapid", and kept on the next visit

### Requirement: Board side panel tabs
The repertoire board's side panel SHALL offer the Builder, Opponent, Comments and Info tabs, and no Explorer tab; move statistics are shown in the Builder tab and on the Opening explorer page.

#### Scenario: Opening the side panel
- **WHEN** the user opens a repertoire on the board
- **THEN** the side panel shows four tabs: Builder, Opponent, Comments and Info

### Requirement: Offline opening statistics are real Masters games
When live explorer data is unavailable, the system SHALL use the saved Masters book (`public/data/opening-book.json`, built from the Lichess Masters database) and SHALL label it as a saved copy of Masters games. Positions not in the saved book SHALL show no statistics. ECO and named opening lines SHALL provide names only, never game counts or results.

#### Scenario: Position outside the saved book
- **WHEN** the live explorer is unavailable and the position is not in the saved book
- **THEN** no game counts or results are shown for its moves
