## MODIFIED Requirements

### Requirement: Local-first storage
The system SHALL store a signed-in user's repertoires, nodes, edges, cards, review logs, deviations, games and game reviews in IndexedDB so the app keeps working when the server is unreachable. When the server answers 401, the client SHALL treat the account as empty and SHALL NOT show data from the browser cache.

#### Scenario: Remote unavailable
- **WHEN** a signed-in user's request to the D1 API fails with a network error or a 5xx status
- **THEN** the app keeps working from the IndexedDB copy

#### Scenario: Server save fails for a new repertoire
- **WHEN** a signed-in user creates a repertoire and the server answers 500
- **THEN** the repertoire is kept in IndexedDB and stays visible

#### Scenario: Signed-out visitor
- **WHEN** the D1 API answers 401
- **THEN** the client shows no repertoires, moves, cards or deviations
