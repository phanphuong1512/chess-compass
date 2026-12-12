## ADDED Requirements

### Requirement: Repertoire arrows name the opening they lead into
On the study board, an arrow for a repertoire move SHALL show the opening name of the position it reaches when that name adds to the current position's name (only the new part inside a family), followed by a percentage. A move that opens nothing new SHALL show the percentage alone. The repertoire's own name SHALL NOT be shown. Labels SHALL be computed at render time, so existing repertoires need no change.

#### Scenario: Vienna second move
- **WHEN** the board shows 1.e4 e5 in a Vienna repertoire
- **THEN** the Nc3 arrow reads "Vienna Game · 100%", and 1.e4 at the start reads "King's Pawn Game · 100%"

#### Scenario: Named reply inside the family
- **WHEN** the board shows 1.e4 e5 2.Nc3 and the opponent's 2...Nc6 leads to "Vienna Game: Max Lange Defense"
- **THEN** that arrow reads "Max Lange Defense" followed by its frequency

### Requirement: Repertoire arrow percentages
For your own moves the arrow percentage SHALL be the move's share of your repertoire lines, never global popularity; for opponent replies it SHALL be how often the reply is played.

#### Scenario: English repertoire start position
- **WHEN** a White repertoire has 77 lines after 1.c4 and 1 line after 1.e4
- **THEN** the c4 arrow reads "English Opening · 99%" and the e4 arrow "King's Pawn Game · 1%"

## REMOVED Requirements

### Requirement: First-move repertoire arrow names the position it reaches
**Reason**: Replaced by "Repertoire arrows name the opening they lead into", which names moves at every ply and adds the percentage.
**Migration**: None; labels are computed at render time.
