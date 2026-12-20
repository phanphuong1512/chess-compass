## ADDED Requirements

### Requirement: Move feedback during line training
During a Learn or Review session the system SHALL mark the user's move on its destination square with a
game-review style badge: Correct for the line's move, Alternative for another known move from that
position (user's repertoire or the course book), Wrong otherwise. Alternative and Wrong moves SHALL be
taken back; an Alternative on the first try SHALL rate the card Hard, not Again.

#### Scenario: Right move
- **WHEN** the line expects Nf3 and the user plays Nf3
- **THEN** Nf3 stays on the board with a green check badge on f3

#### Scenario: Move from another line
- **WHEN** the line expects Nf3, the user plays c4, and c4 is in the user's repertoire from this position
- **THEN** c4 shows the Alternative badge, is taken back, and the coach says it belongs to another line

#### Scenario: Wrong move
- **WHEN** the user plays a move that is neither the line's move nor a known alternative
- **THEN** the move shows the Wrong badge and is taken back, and the card is rated Again
