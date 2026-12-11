## ADDED Requirements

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
