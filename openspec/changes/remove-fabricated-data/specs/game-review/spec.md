## MODIFIED Requirements

### Requirement: Engine runs in the browser
The system SHALL evaluate positions with Stockfish WebAssembly served from `public/stockfish/`, using the multi-threaded build when the browser supports it and the single-threaded build otherwise. When Stockfish cannot evaluate a position the system SHALL report that no evaluation is available and SHALL NOT substitute a static or estimated evaluation.

#### Scenario: No SharedArrayBuffer
- **WHEN** the browser cannot run multi-threaded WebAssembly
- **THEN** the single-threaded Stockfish build is loaded

#### Scenario: Engine unavailable
- **WHEN** Stockfish fails to evaluate a position
- **THEN** the evaluation shows no number and the review reports that the engine was unavailable

## ADDED Requirements

### Requirement: Player ratings come from the game
The review SHALL show each player's rating as recorded in the game, or "—" when the game has none, and SHALL NOT show a rating estimated from accuracy.

#### Scenario: Game without ratings
- **WHEN** a reviewed game has no rating for White
- **THEN** the rating row shows "—" for White
