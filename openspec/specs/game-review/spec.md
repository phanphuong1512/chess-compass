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
The system SHALL evaluate positions with Stockfish WebAssembly served from `public/stockfish/`, using the multi-threaded build when the browser supports it and the single-threaded build otherwise.

#### Scenario: No SharedArrayBuffer
- **WHEN** the browser cannot run multi-threaded WebAssembly
- **THEN** the single-threaded Stockfish build is loaded

### Requirement: Reviews are cached
The system SHALL cache completed game reviews in memory and in IndexedDB, keyed per game, and SHALL reuse a cached review instead of re-analyzing.

#### Scenario: Reopen a reviewed game
- **WHEN** a user opens the review of a game that was already analyzed
- **THEN** the cached review is shown without running the engine again
