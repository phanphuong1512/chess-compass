## ADDED Requirements

### Requirement: Duplicate stored moves are ignored
The system SHALL treat a move stored more than once for the same repertoire and position as one move, and SHALL seed the default repertoires at most once even when startup runs twice.

#### Scenario: Doubled edges
- **WHEN** the same edge is loaded twice into the repertoire DAG
- **THEN** the repertoire has the same lines as with a single copy
