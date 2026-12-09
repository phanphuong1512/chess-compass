## ADDED Requirements

### Requirement: Offline opening statistics are real Masters games
When live explorer data is unavailable, the system SHALL use the saved Masters book (`public/data/opening-book.json`, built from the Lichess Masters database) and SHALL label it as a saved copy of Masters games. Positions not in the saved book SHALL show no statistics. ECO and named opening lines SHALL provide names only, never game counts or results.

#### Scenario: Position outside the saved book
- **WHEN** the live explorer is unavailable and the position is not in the saved book
- **THEN** no game counts or results are shown for its moves
