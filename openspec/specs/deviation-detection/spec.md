# deviation-detection Specification

## Purpose
Compare a user's real online games against their repertoire to find where they or their opponent left preparation, so those positions can be turned into drills. Implemented in `lib/chess/deviations.ts`, with game import in `lib/api/lichess.ts` and `lib/api/chesscom.ts`.

## Requirements

### Requirement: Games are imported from Lichess and Chess.com
The system SHALL import a user's recent games by username from Lichess and from Chess.com public APIs.

#### Scenario: Import by username
- **WHEN** a user enters a Lichess or Chess.com username and starts a sync
- **THEN** their recent games are fetched and stored locally with platform, players, date and PGN

### Requirement: Only games matching repertoire color are analyzed
The system SHALL determine the user's color in each game from the player names and SHALL skip games where that color differs from the repertoire's color.

#### Scenario: White repertoire, game played as Black
- **WHEN** a game where the user played Black is analyzed against a White repertoire
- **THEN** the game is skipped and not counted as analyzed

### Requirement: First deviation per game is reported
The system SHALL walk each game ply by ply through the repertoire graph and SHALL report only the first point where the played move is not among the repertoire's prepared moves at a position that has prepared moves.

#### Scenario: Player deviates
- **WHEN** on the user's turn the played move is not a prepared move
- **THEN** a player deviation is recorded with the played move, the first prepared move, the position FEN and the ply, and analysis of that game stops

#### Scenario: Opponent plays a novelty
- **WHEN** on the opponent's turn the played move is not covered by the repertoire
- **THEN** an opponent deviation is recorded with no prepared move, and analysis of that game stops

#### Scenario: Game leaves the repertoire tree
- **WHEN** the current position is not a node in the repertoire graph
- **THEN** analysis of that game stops without recording a deviation

### Requirement: Player deviations are graded by centipawn loss
The system SHALL grade a player deviation as blunder (≥200 cp), mistake (≥90 cp), inaccuracy (≥30 cp) or ok, from the loss between Stockfish evaluations of the position before and after the move, seen from the mover's side. When Stockfish cannot evaluate either position, the deviation SHALL be left ungraded. Opponent deviations are not graded.

#### Scenario: Large loss
- **WHEN** a player deviation has a centipawn loss of 250
- **THEN** it is categorized as a blunder with event type error

#### Scenario: Engine unavailable
- **WHEN** Stockfish cannot evaluate the position after a player deviation
- **THEN** the deviation is stored without a centipawn loss or category

### Requirement: Deviations aggregate per game
The system SHALL summarize deviations per game with the worst event type, the worst engine category, the worst drillable deviation and whether any deviation was drilled.

#### Scenario: Game with several deviations
- **WHEN** a game has an inaccuracy and a blunder across repertoires
- **THEN** the game summary's worst category is blunder

### Requirement: Deviations become training
The system SHALL let a user add a deviation to training and SHALL mark it as added so it is not offered again.

#### Scenario: Add to training
- **WHEN** a user adds a deviation to training
- **THEN** the deviation is flagged added_to_training in storage

### Requirement: The games list explains each game's repertoire status
Each row of the games list SHALL show the repertoire the game was checked against and one status: in book (with the number of moves), opponent left the book (with the move), the user left the book (with the move), or off-book. Hovering, focusing or tapping a status SHALL explain it in words, naming the move played and, when the user left the book, the prepared move. The result SHALL show each side's score and, when the platform recorded it, the user's rating change.

#### Scenario: Opponent leaves the book
- **WHEN** the opponent plays 2...c5 and the repertoire has no answer to it
- **THEN** the row reads "Opp. off-book · move 2" and its explanation names 2...c5

#### Scenario: Rating change from Lichess
- **WHEN** a Lichess game's PGN records `WhiteRatingDiff "+6"` and the user played White
- **THEN** the result shows +6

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
