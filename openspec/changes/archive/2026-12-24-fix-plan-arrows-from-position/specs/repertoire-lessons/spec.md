## ADDED Requirements

### Requirement: Plans grow out of the position reached
Every arrow SHALL start from a piece standing on the final position and SHALL be playable there, or after the earlier arrows of the same side, without waiting for an exchange or a reply. Engine moves SHALL come from the next three moves of each side. When they leave the learner fewer than two moves to draw, the engine's choice with the learner to move SHALL fill in. At least one key square SHALL be circled.

#### Scenario: A move that needs a trade first
- **WHEN** the engine expects ...Nxd4, Qxd4 and then Qc5, and a white knight stands on d4
- **THEN** no arrow goes from d4 to c5

#### Scenario: No outpost for the learner
- **WHEN** no square is an outpost and d6 is a hole that the learner's knight attacks
- **THEN** d6 is circled
