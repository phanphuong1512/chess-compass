## ADDED Requirements

### Requirement: Learn reviews each line from memory
In Learn mode, after the user plays a line guided by arrows, the system SHALL show the line's plan and then replay the same line from its first move without arrows before moving to the next line. Only this recall pass SHALL grade moves, with the Review rules: correct first try Good, correct after a hint Hard, wrong Again. Moves missed in the recall pass SHALL be replayed before the line counts as done.

#### Scenario: Line learned
- **WHEN** the user finishes a line with the arrows in a Learn lesson
- **THEN** the same line starts again without arrows, and the next line starts only after it is played

#### Scenario: Guided pass is not graded
- **WHEN** the user plays a new move by following the arrow
- **THEN** its card is not scheduled until the user plays it from memory in the recall pass
