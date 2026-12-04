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
The system SHALL grade a player deviation as blunder (≥200 cp), mistake (≥90 cp), inaccuracy (≥30 cp) or ok, using Lichess cloud eval when available and a local evaluation otherwise.

#### Scenario: Large loss
- **WHEN** a player deviation has a centipawn loss of 250
- **THEN** it is categorized as a blunder with event type error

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
