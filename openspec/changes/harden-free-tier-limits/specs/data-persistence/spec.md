## ADDED Requirements

### Requirement: Graph download only when it changed
The server SHALL keep a revision number per user, raised by every write to the user's moves or cards.
On load the app SHALL ask for that number and use its IndexedDB copy of the graph while the number is
the one it last downloaded; otherwise it SHALL download the graph again and replace its copy.

#### Scenario: Reopening the app with nothing changed
- **WHEN** the user reloads the app and no move or card changed on the server since the last download
- **THEN** the graph comes from IndexedDB and is not downloaded

#### Scenario: Changed on another device
- **WHEN** the user reviewed cards on another device since the last download
- **THEN** the next load downloads the graph and shows those reviews

### Requirement: Graph downloaded in pages
A full graph download SHALL be split into pages of at most 1,500 moves (per repertoire, with the
positions they touch) and 1,500 cards, so no single request serialises the whole graph.

#### Scenario: Large repertoire
- **WHEN** a user with 6,000 moves in one repertoire loads the app on a new device
- **THEN** the moves arrive in 4 requests and the app shows the full repertoire
