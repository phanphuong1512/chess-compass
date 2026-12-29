## ADDED Requirements

### Requirement: Play against a scouted player's Twin
For a scouting report the system SHALL offer a game against a bot built from the sample. In a position
the player reached in the sample it SHALL play one of their moves there, with probability proportional
to the games. The game SHALL be available only to accounts without free-plan limits.

#### Scenario: Book move
- **WHEN** the bot is to move in a position where the player chose 1.e4 in 9 games and 1.d4 in 1
- **THEN** it plays 1.e4 about nine times in ten and says the move comes from their games

#### Scenario: Free account
- **WHEN** an account with free-plan limits opens a scouting report
- **THEN** the banner links to the pricing page instead of starting a game

### Requirement: The Twin plays at the player's level and in their style
Outside the player's moves, the Twin SHALL play a Stockfish candidate whose loss matches a loss drawn
from the player's measured losses for that game phase, or from a rating model when fewer than 30 are
measured. Captures and checks SHALL be favoured or avoided by the player's capture-and-check rate
against their opponents.

#### Scenario: No evaluations in the sample
- **WHEN** the sample's games carry no per-move evaluations
- **THEN** the losses come from the rating model and the game says so
