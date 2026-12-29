# puzzles Specification

## Purpose

Where puzzles come from and how a puzzle is solved.

## Requirements

### Requirement: Puzzles come from Lichess
The system SHALL serve the Lichess daily puzzle and puzzles by theme from the Lichess puzzle API, and SHALL show an error instead of a substitute puzzle when Lichess is unavailable.

#### Scenario: Lichess unreachable
- **WHEN** the puzzle API request fails
- **THEN** the user sees an error with a retry and no stand-in puzzle

### Requirement: The whole solution is played
The user SHALL play every move of the solution; the opponent's replies SHALL be played automatically. A wrong move SHALL mark the puzzle as failed; on the final move any checkmate SHALL be accepted.

#### Scenario: Alternative mate
- **WHEN** the last solution move is a mate and the user plays a different move that also mates
- **THEN** the puzzle is solved
