## MODIFIED Requirements

### Requirement: Duplicate stored moves are ignored
The system SHALL treat a move stored more than once for the same repertoire and position as one move, and SHALL seed the default repertoires at most once even when startup runs twice. This SHALL hold for every view built from the stored moves, including the repertoire graph, not only for the repertoire DAG.

#### Scenario: Doubled edges
- **WHEN** the same edge is loaded twice into the repertoire DAG
- **THEN** the repertoire has the same lines as with a single copy

#### Scenario: Doubled move in the graph
- **WHEN** a move such as `4. g3` is stored twice for the same position and repertoire
- **THEN** the graph shows one `4. g3` box with one copy of each continuation
