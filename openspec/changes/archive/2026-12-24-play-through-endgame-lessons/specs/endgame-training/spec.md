## ADDED Requirements

### Requirement: Lessons are played move by move
Every endgame position SHALL open on a lesson the user plays on the board. Each step SHALL say what the move is
for before it and what it did after it, play the opponent's reply, and open the next step by itself; another move
SHALL be taken back with a note. The lesson SHALL end with one thing to remember and the button to the drill, which
can also be reached at any time. Every lesson move SHALL keep the stated result in the tablebase.

#### Scenario: Playing a step
- **WHEN** the user plays the shown move Rd1+ in the Lucena lesson
- **THEN** the reason appears, Black answers Ke7 and the next step asks for Rd4

#### Scenario: Another move
- **WHEN** the user plays a different legal move during the lesson
- **THEN** the piece returns and a note names the lesson's move

### Requirement: Lessons draw the plan on the board
In a lesson the board SHALL draw the road ahead from the position shown: the piece that moves now in green, pieces
that join later in blue, and a circle where each is heading; long plans show their next four moves. After a move the
drawing SHALL advance to the next stage, tint the squares the moved piece controls and point red arrows at what it
threatens. A legend SHALL name the colours in use.

#### Scenario: Opening the Lucena lesson
- **WHEN** the lesson opens
- **THEN** green arrows lead the rook to the bridge square and blue arrows lead the king to the square beside it

#### Scenario: After a move
- **WHEN** the user has played a step
- **THEN** its arrow is gone, the next stage is drawn and the squares the moved piece controls are tinted
