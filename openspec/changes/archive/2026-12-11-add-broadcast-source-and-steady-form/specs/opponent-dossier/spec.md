## ADDED Requirements

### Requirement: A Lichess broadcast can be a source of games
Scouting and Mistake review SHALL accept a link to a Lichess broadcast, either to a tournament or to one of its rounds. The system SHALL download the finished games of every round of that tournament and let the user pick the player whose games are used, as with a PGN file. A link that is not a Lichess broadcast SHALL be refused with a message.

#### Scenario: Round link
- **WHEN** the user pastes the link to round 3 of a tournament and picks Carlsen
- **THEN** the report covers Carlsen's finished games from every round of that tournament

#### Scenario: Not a broadcast link
- **WHEN** the user pastes a link to a Lichess study
- **THEN** nothing is downloaded and a message asks for a broadcast link

### Requirement: The source form keeps its layout
Switching between the source tiles SHALL NOT move the filters or the submit button. The account form, its filters and its submit button SHALL fit a 1366×768 screen without scrolling.

#### Scenario: Switch from Chess.com to PGN file
- **WHEN** the user switches from the Chess.com tile to the PGN file tile
- **THEN** the filters and the submit button stay where they were
