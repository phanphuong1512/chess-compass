## MODIFIED Requirements

### Requirement: Player deviations are graded by centipawn loss
The system SHALL grade a player deviation as blunder (≥200 cp), mistake (≥90 cp), inaccuracy (≥30 cp) or ok, from the loss between Stockfish evaluations of the position before and after the move, seen from the mover's side. When Stockfish cannot evaluate either position, the deviation SHALL be left ungraded. Opponent deviations are not graded.

#### Scenario: Large loss
- **WHEN** a player deviation has a centipawn loss of 250
- **THEN** it is categorized as a blunder with event type error

#### Scenario: Engine unavailable
- **WHEN** Stockfish cannot evaluate the position after a player deviation
- **THEN** the deviation is stored without a centipawn loss or category
