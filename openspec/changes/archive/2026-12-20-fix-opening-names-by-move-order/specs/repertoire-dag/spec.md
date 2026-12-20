## ADDED Requirements

### Requirement: Import from a Lichess study
The PGN import SHALL accept a Lichess study as a study or chapter URL, a `.pgn` or `/api/study` export URL,
or a bare 8-character id, and SHALL fetch its PGN on the server. It SHALL answer a clear message when the
study is private or missing, when Lichess rate-limits the request, and when the study has no moves.

#### Scenario: Chapter URL
- **WHEN** the user pastes https://lichess.org/study/AbCdEfGh/IjKlMnOp
- **THEN** only that chapter's PGN is imported

#### Scenario: Rate-limited
- **WHEN** Lichess answers 429
- **THEN** the import says Lichess is rate-limiting requests and to try again in a moment
