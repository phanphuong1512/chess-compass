## MODIFIED Requirements

### Requirement: Library courses on the position
The system SHALL list the library courses whose lines reach the current position, with the number of lines and the moves they play next. The courses SHALL share one panel with the user's lines, as a second tab, so both are reachable without scrolling the page.

#### Scenario: Course next move
- **WHEN** the user clicks a course's next move
- **THEN** the move is played on the explorer board

#### Scenario: Switch to courses
- **WHEN** the user selects the "Library courses" tab
- **THEN** the panel shows the courses with their line counts in place of the user's lines

## ADDED Requirements

### Requirement: Explorer fits one screen on desktop
On screens at least 1024px wide and 720px tall, the system SHALL show the board, its navigation and FEN controls, the engine lines, the database moves and the top of the lines panel without scrolling the page. The board SHALL shrink with the viewport height, and only the lines panel SHALL scroll when the user has more lines than fit. On narrower screens the sections stack and the page scrolls.

#### Scenario: Laptop screen
- **WHEN** the explorer is open at 1440×900 with the engine on
- **THEN** the board, the database moves and the first lines of the user's repertoire are all visible without scrolling the page

#### Scenario: Many lines
- **WHEN** more of the user's lines pass through the position than fit in the panel
- **THEN** the lines panel scrolls inside itself and the board stays in view
