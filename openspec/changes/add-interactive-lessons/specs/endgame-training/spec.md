## ADDED Requirements

### Requirement: Interactive lesson steps
A lesson step MAY name a move the learner must play. On such a step the board SHALL be live: playing
that move SHALL advance the lesson and play the opponent's reply, if any; any other move SHALL be taken
back with feedback. Steps without a move SHALL advance with a Next button.

#### Scenario: Learner plays the arrowed move
- **WHEN** a step shows the arrow Rh1–h5 and expects h1h5, and the learner plays Rh5+
- **THEN** the rook stays on h5, the next step's text and drawings appear without pressing Next

#### Scenario: Learner plays another move
- **WHEN** the step expects h1h5 and the learner plays Ke2
- **THEN** the move is taken back with the Wrong badge and the step stays

### Requirement: Lesson drawings
Lesson steps SHALL draw arrows and square marks in four brushes with fixed meaning: green for the plan or
good move, blue for a piece's route, red for danger, yellow for a key square. Squares MAY be tinted or circled.

#### Scenario: Confinement triangle
- **WHEN** a step marks the squares the enemy king is confined to with tinted green squares
- **THEN** those squares are tinted under the pieces and the step's arrows are drawn on top

### Requirement: Lesson sections and exercises
A lesson SHALL be a list of sections, theory or exercise, shown in order with a tick on finished ones.
An exercise SHALL start the tablebase drill from its position and SHALL be finished when its goal is met.

#### Scenario: Triangle exercise
- **WHEN** an exercise asks to confine the king to a triangle and the defending king has no legal square outside it
- **THEN** the exercise is marked finished and the next section opens

### Requirement: Lesson moves keep the result
Every expected, accepted or reply move in a lesson SHALL be legal and SHALL keep the position's goal by
the tablebase; the catalog check SHALL fail otherwise.

#### Scenario: Losing move in content
- **WHEN** a lesson step expects a move that turns a win into a draw
- **THEN** the catalog verification fails and names the step
