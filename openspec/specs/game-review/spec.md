# game-review Specification

## Purpose
Analyze a full game with Stockfish to classify every move, compute accuracy and surface key moments for review. Implemented in `lib/chess/gameReview.ts`, `lib/chess/stockfish.ts` and `components/study/GameReviewModal.tsx`.

## Requirements

### Requirement: Moves are classified
The system SHALL classify each move as one of: brilliant, great, best, forced, excellent, good, book, inaccuracy, mistake, miss or blunder, based on engine evaluation before and after the move.

#### Scenario: Only legal move
- **WHEN** the mover had exactly one legal move
- **THEN** the move is classified as forced

### Requirement: Accuracy per side
The system SHALL compute an accuracy percentage for White and for Black from the win-probability change of each of their moves.

#### Scenario: Review completes
- **WHEN** full-game analysis finishes
- **THEN** the result includes a White accuracy and a Black accuracy between 0 and 100

### Requirement: Engine runs in the browser
The system SHALL evaluate positions with Stockfish WebAssembly served from `public/stockfish/`, using the multi-threaded build when the browser supports it and the single-threaded build otherwise. When Stockfish cannot evaluate a position the system SHALL report that no evaluation is available and SHALL NOT substitute a static or estimated evaluation.

#### Scenario: No SharedArrayBuffer
- **WHEN** the browser cannot run multi-threaded WebAssembly
- **THEN** the single-threaded Stockfish build is loaded

#### Scenario: Engine unavailable
- **WHEN** Stockfish fails to evaluate a position
- **THEN** the evaluation shows no number and the review reports that the engine was unavailable

### Requirement: Reviews are cached
The system SHALL cache completed game reviews in memory and in IndexedDB, keyed per game, and SHALL reuse a cached review instead of re-analyzing.

#### Scenario: Reopen a reviewed game
- **WHEN** a user opens the review of a game that was already analyzed
- **THEN** the cached review is shown without running the engine again

### Requirement: Start position eval is not invented
The system SHALL take the eval of the start position from the engine when the engine ran, and otherwise SHALL use the +15 centipawns Lichess assumes for it, so no review uses an eval that comes from neither.

#### Scenario: Engine review
- **WHEN** a game is reviewed with Stockfish
- **THEN** the first entry of the eval history is the engine's eval of the start position

#### Scenario: Lichess server analysis
- **WHEN** a game is graded from Lichess server analysis without running the engine
- **THEN** the first entry of the eval history is +15 centipawns, as on Lichess

### Requirement: The report leads with accuracy
The report of an analysed game SHALL show the players and their accuracy first, then every move grade with its
name and count, then the phases, and the comparison chart last. In the list of games, a game without a review
SHALL say "Open game", since opening it does not start the analysis.

#### Scenario: Report on a phone
- **WHEN** an analysis finishes on a phone
- **THEN** both accuracy figures come before the comparison chart and each grade has its name next to its icon

### Requirement: Stepping keeps the board in sight
While a user steps through an analysed game on a phone, the board and the step buttons SHALL stay on screen, and
the current move SHALL be shown with its real number.

#### Scenario: Stepping forward on a phone
- **WHEN** a user presses next until Black's 9th move
- **THEN** the board still shows, with "9... Bd6", its grade and the better move below it

### Requirement: Player ratings come from the game
The review SHALL show each player's rating as recorded in the game, or "—" when the game has none, and SHALL NOT show a rating estimated from accuracy.

#### Scenario: Game without ratings
- **WHEN** a reviewed game has no rating for White
- **THEN** the rating row shows "—" for White
