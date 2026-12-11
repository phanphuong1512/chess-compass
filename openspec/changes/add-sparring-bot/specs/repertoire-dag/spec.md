## ADDED Requirements

### Requirement: Play against the bot from a repertoire
The repertoire page SHALL offer a game against a bot that answers with the opponent moves stored in
the repertoire while the game stays in it, then plays at a chosen rating. A user move that differs from
the repertoire's prepared move SHALL be flagged with the prepared move.

#### Scenario: Leaving the repertoire
- **WHEN** the repertoire prepares 4.dxe4 and the user plays 4.Nf6
- **THEN** the move is marked and the prepared move is shown
