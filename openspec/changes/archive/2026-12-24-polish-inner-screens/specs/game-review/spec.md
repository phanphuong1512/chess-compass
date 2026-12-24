## ADDED Requirements

### Requirement: The report leads with accuracy
The report of an analysed game SHALL show the players and their accuracy first, then every move grade with its
name and count, then the phases, and the comparison chart last. In the list of games, a game without a review
SHALL say "Open game", since opening it does not start the analysis.

#### Scenario: Report on a phone
- **WHEN** an analysis finishes on a phone
- **THEN** both accuracy figures come before the comparison chart and each grade has its name next to its icon

### Requirement: Stepping keeps the board in sight
While a user steps through an analysed game on a phone, the board and the step buttons SHALL stay on screen, and
the current move SHALL be shown with its real number.

#### Scenario: Stepping forward on a phone
- **WHEN** a user presses next until Black's 9th move
- **THEN** the board still shows, with "9... Bd6", its grade and the better move below it
