## ADDED Requirements

### Requirement: A PGN file can be a source of games
Scout and Mistake review SHALL accept a PGN file (picked, dropped, or pasted; at most 5 MB) as a source next to online accounts. The user SHALL pick the player in the file, listed by number of games; every finished game of that player SHALL be used, without the online filters, and pooled with the games of any online accounts.

#### Scenario: Scout from a club PGN
- **WHEN** the user loads a PGN of 12 club games and picks "Ann"
- **THEN** the report is built from Ann's games in the file and says the source is PGN

#### Scenario: PGN without finished games
- **WHEN** the file has no game with a result
- **THEN** a message says no finished games were found and nothing is loaded

### Requirement: Scout filters are visible on the form
The Scout form SHALL show the time controls as tiles that can each be switched on or off, the period, the game limit and a "Rated games only" option without opening a panel.

#### Scenario: Pick two time controls
- **WHEN** the user switches off every time control except Rapid and Classical
- **THEN** only rapid and classical games are downloaded
