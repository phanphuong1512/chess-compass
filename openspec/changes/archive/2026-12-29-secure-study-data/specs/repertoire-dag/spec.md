## MODIFIED Requirements

### Requirement: Illegal moves are rejected
The system SHALL reject a move that is not legal in the from-position, both in the in-browser graph and in `POST /api/study/moves`, where the resulting position must also match the submitted `toFen`.

#### Scenario: Illegal SAN
- **WHEN** a caller adds a SAN that is illegal from the given FEN
- **THEN** an error is thrown and the graph is unchanged

#### Scenario: Illegal move sent to the API
- **WHEN** `POST /api/study/moves` receives a SAN that is illegal from `fromFen`, or a `toFen` that the move does not produce
- **THEN** the response status is 400 and nothing is stored
