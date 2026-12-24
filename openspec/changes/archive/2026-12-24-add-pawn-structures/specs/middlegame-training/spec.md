## ADDED Requirements

### Requirement: Pawn structures teach the plans of both sides
The middlegame page SHALL have a part for tactics and a part for pawn structures. Each structure SHALL show its bare
pawns with the plans and key squares of White or Black drawn on the board, which openings it comes from, who wants to
trade pieces and the common mistake. Its address SHALL open the same structure again.

#### Scenario: Looking at Black's plans
- **WHEN** the user opens a structure and chooses Black's plans
- **THEN** the board turns to Black and shows Black's arrows, key squares and three plans

### Requirement: Structures are played, then practised
Each structure SHALL have a model master game played move by move with the reason for each move, and a practice where
only the goal of each move is shown. In practice the move SHALL stay hidden until it is found or the user asks to see
it, and another move SHALL be answered with a hint to the goal instead of being called a mistake. A structure counts
as done once both are played to the end; skipping does not count.

#### Scenario: Another move in practice
- **WHEN** the user plays a move the game did not
- **THEN** the piece goes back and the user is told that the game went another way, without seeing the move
