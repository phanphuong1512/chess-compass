## ADDED Requirements

### Requirement: Syncing keeps stored games and reports failures
A sync SHALL add each account's recent games to the stored ones. An account that cannot be synced SHALL be named in a visible message and SHALL keep its earlier games and sync time. An account name that does not exist on its platform SHALL NOT be saved.

#### Scenario: One account fails
- **WHEN** one of two accounts cannot be downloaded
- **THEN** the other account's games are updated, no stored game is lost, and the page names the account that failed

#### Scenario: Unknown username
- **WHEN** the user adds a username that the platform does not have
- **THEN** the form says so and the account is not saved

### Requirement: Imported PGN games are kept with the side the user played
The system SHALL store every finished game of an imported PGN and SHALL use the side the user chose when no connected account played it. A PGN without a finished game SHALL be refused with a message in the dialog.

#### Scenario: Club game as Black
- **WHEN** the user imports a game between two other names and chooses Black
- **THEN** the game stays in the list after a reload and is checked as a Black game
