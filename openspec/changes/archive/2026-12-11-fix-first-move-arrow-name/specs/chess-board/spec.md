## ADDED Requirements

### Requirement: First-move repertoire arrow names the position it reaches
On the starting position, when the repertoire has a single first move, its arrow badge SHALL show the ECO opening name of the position that move reaches, or the percentage when that name does not fit the badge. The badge SHALL NOT show the repertoire's name.

#### Scenario: Vienna repertoire on move one
- **WHEN** a white repertoire named "Vienna Game" starts with 1.e4 and the board is at the starting position
- **THEN** the arrow on e2-e4 reads "King's Pawn Game", not "Vienna Game"
