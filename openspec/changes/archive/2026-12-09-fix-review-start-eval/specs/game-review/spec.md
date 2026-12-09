## ADDED Requirements

### Requirement: Start position eval is not invented
The system SHALL take the eval of the start position from the engine when the engine ran, and otherwise SHALL use the +15 centipawns Lichess assumes for it, so no review uses an eval that comes from neither.

#### Scenario: Engine review
- **WHEN** a game is reviewed with Stockfish
- **THEN** the first entry of the eval history is the engine's eval of the start position

#### Scenario: Lichess server analysis
- **WHEN** a game is graded from Lichess server analysis without running the engine
- **THEN** the first entry of the eval history is +15 centipawns, as on Lichess
