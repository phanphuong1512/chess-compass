## ADDED Requirements

### Requirement: Repertoire page offers master games of its opening
The repertoire overview SHALL show a Master Games card after the chapters, listing up to 20 Lichess Masters games that reach the repertoire's trunk or chapter positions, without duplicates. Each game SHALL be readable move by move, with the move where it leaves the repertoire marked, and SHALL count as read once replayed to its last move.

#### Scenario: Reading a master game
- **WHEN** the user opens Master Games on a Caro-Kann repertoire and steps a game to its final move
- **THEN** the game is marked read and the card's count rises by one, up to the number of games listed

### Requirement: Repertoire page offers tactics from its opening
The repertoire overview SHALL show a Tactics card when the repertoire's opening family is known, serving Lichess puzzles from games of that family. A puzzle SHALL count toward the goal of 20 only once, and only when solved without a wrong move or the shown solution.

#### Scenario: Solving an opening puzzle
- **WHEN** the user trains Tactics on a Vienna repertoire and solves a puzzle cleanly
- **THEN** the puzzle came from the Vienna Game family and the card shows one more solved puzzle
