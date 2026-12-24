## MODIFIED Requirements

### Requirement: Lessons draw the plan on the board
In a lesson the board SHALL draw the road ahead from the position shown: the piece that moves now in green, pieces
that join later in blue, and each square they are heading for filled in amber; long plans show their next four moves.
After a move the drawing SHALL advance to the next stage, tint the squares the moved piece controls and point red arrows
at what it threatens. A legend SHALL name the colours in use.

#### Scenario: Opening the Lucena lesson
- **WHEN** the lesson opens
- **THEN** green arrows lead the rook to the bridge square and blue arrows lead the king to the square beside it

#### Scenario: After a move
- **WHEN** the user has played a step
- **THEN** its arrow is gone, the next stage is drawn and the squares the moved piece controls are tinted
