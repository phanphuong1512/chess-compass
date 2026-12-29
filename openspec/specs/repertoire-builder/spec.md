# repertoire-builder Specification

## Purpose

The figures shown while building a repertoire: candidate moves, engine evaluations and the board heatmap.

## Requirements

### Requirement: Candidate move figures are measured
The move table SHALL show only measured figures: games and results from the explorer data at the chosen rating, "Prob." as the move's share of the listed moves' games, and "Cov." as the share of the next opponent replies, by games, that the repertoire answers. A figure without data SHALL show "—".

#### Scenario: Move without games
- **WHEN** a candidate move has no games in the data
- **THEN** its games, results and probability show "—"

### Requirement: Engine figures come from Stockfish only
Evaluations and move quality icons SHALL appear only for moves Stockfish analysed, and out-of-book candidates SHALL come only from Stockfish lines.

#### Scenario: No engine analysis
- **WHEN** Stockfish has not analysed a candidate
- **THEN** no quality icon and no evaluation number are shown for it

### Requirement: Board heatmap shows engine scores only
The heatmap SHALL label only moves with a Stockfish score or an immediate checkmate.

#### Scenario: Unanalysed move
- **WHEN** a legal move is not in the engine's lines and does not mate
- **THEN** its square has no heatmap label
