# game-coach Specification

## Purpose

How a reviewed game is explained: turning point, better moves, themes and answers to the user's own tries.

## Requirements

### Requirement: Coach explanation in game review
For a mistake in a reviewed game the system SHALL explain in words what went wrong, the better move with a playable line, and one idea to remember.
For the move that lost the most winning chances it SHALL say that it was the turning point. Lines SHALL come from the engine and contain only legal moves.

#### Scenario: Turning point
- **WHEN** the user opens the move with the largest loss in the game
- **THEN** the coach says it was the turning point, with the winning chances before and after

### Requirement: Ask about the position
The coach SHALL answer, for the position on the board: what happens if another move is played, what the last move threatens, and what the plan is.

#### Scenario: Another move
- **WHEN** the user plays a different move on the board
- **THEN** the coach compares its winning chances with the best move and shows the reply that matters

#### Scenario: Threat
- **WHEN** the user asks what the move threatens
- **THEN** the coach shows what would be played if the opponent passed, or says that there is no direct threat

#### Scenario: Engine unavailable
- **WHEN** the engine cannot run
- **THEN** the coach says so and the rest of the review keeps working
