## ADDED Requirements

### Requirement: Twin game setup
Before a Twin game the user SHALL choose a side (White, Random or Black; a side the player never played is disabled) and a strength from 300 Elo below to 300 Elo above the player's level in 100 Elo steps. At their real level the Twin SHALL use the errors measured from their games; at another strength it SHALL use the error model for that rating. The Twin banner SHALL be shown as the bottom strip of the report's player card.

#### Scenario: A stronger Twin
- **WHEN** the user picks Black and +200 and starts the game
- **THEN** the user plays Black against a Twin that plays their openings and then errs like a player rated 200 above them
