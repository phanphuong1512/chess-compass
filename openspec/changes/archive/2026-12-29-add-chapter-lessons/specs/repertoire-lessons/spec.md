## ADDED Requirements

### Requirement: Repertoires are shown as chapters and sub-variations
The system SHALL group a repertoire's lines into chapters named at the variation level of the
opening name, and SHALL split each chapter at every branch point into nested sub-variations, each
with its moves, its lines, the learned and total count of the repertoire side's moves, and one
action: Review when any of its moves are due, else Learn when any are new, else Practice.

#### Scenario: Najdorf lines
- **WHEN** a Black repertoire holds lines of the Najdorf with 6.Be3 and 6.Bg5
- **THEN** they sit in one Najdorf chapter, with 6.Be3 and 6.Bg5 as sub-variations of it

#### Scenario: Action follows progress
- **WHEN** a sub-variation has a due move
- **THEN** its action is Review, and it trains only the lines of that sub-variation

### Requirement: Learn is a guided lesson
In Learn mode the system SHALL play the opponent's moves automatically, SHALL show an arrow for
each of the user's moves together with the comment or idea stored on that move, and SHALL only
teach lines that contain moves the user has not learned yet.

#### Scenario: Next move shown
- **WHEN** it is the user's turn in a Learn lesson
- **THEN** the board shows an arrow from and to the squares of the expected move

### Requirement: Mistakes are replayed before a line counts as done
When the user plays a wrong move, the system SHALL undo it, SHALL rate that move Again in Learn
and Review, and SHALL ask for every missed move again at the end of the line; the line is complete
only after each missed move has been played correctly.

#### Scenario: One mistake in a line
- **WHEN** the user plays a wrong move once and then finishes the line
- **THEN** the position of that move is shown again and the line completes after the correct move is played

### Requirement: Lesson grading respects the schedule
The system SHALL rate a correct first try Good only for moves the session should schedule (new
moves in Learn, due or new moves in Review), SHALL rate a correct move after a hint Hard in Review,
SHALL grade each move at most once per session, and SHALL NOT change any card in Practice.

#### Scenario: Practice leaves cards alone
- **WHEN** the user plays a line in Practice, with or without mistakes
- **THEN** no card's schedule changes
