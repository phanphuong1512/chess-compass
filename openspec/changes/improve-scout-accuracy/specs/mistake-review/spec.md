## MODIFIED Requirements

### Requirement: Only the account's own moves are drilled
The system SHALL drill only moves played by the loaded account, judged as on Lichess (the platform's own judgement when given, else a loss of winning chances of 10 points or more for a mistake and 15 or more for a blunder, with Lichess's rules for forced mates), and SHALL never drill a move played by its opponents.

#### Scenario: Opponent blunders
- **WHEN** the opponent of the loaded account blunders in a game
- **THEN** that move does not appear in the drill

#### Scenario: Board side
- **WHEN** a drill position is shown
- **THEN** the board is oriented for the loaded account's colour in that game and it is that colour to move
