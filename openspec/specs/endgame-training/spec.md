# endgame-training Specification

## Purpose

Endgame drills judged by the Lichess tablebase: theoretical positions grouped into syllabus chapters, each won or held against perfect defence, with mastery tracked by spaced clean runs.

## Requirements

### Requirement: Tablebase-judged endgame drills
An endgame drill SHALL start from a catalog position with a goal (win or draw) for the side to move. Every user move SHALL be judged by the Lichess tablebase. A move that lowers the theoretical result SHALL NOT be played; the user SHALL see why, with the moves that keep the result, and choose to retry or to play it out.

#### Scenario: Losing move in the square of the pawn
- **WHEN** the user, needing a draw, plays a king move that leaves the square of the pawn
- **THEN** the move is refused with "This move turns a draw into a loss" and arrows to the drawing moves

### Requirement: Perfect defence
The opponent SHALL always reply with a move that keeps its best tablebase result, resisting longest when it is lost.

#### Scenario: Lost defender
- **WHEN** the defender is lost
- **THEN** it plays the move with the longest distance to mate

### Requirement: Mastery by spaced clean runs
A run SHALL count only when it reaches the goal with no mistake, hint or take-back. A counted run SHALL solve a new position; another one at least 2 days later SHALL confirm it; another at least 7 days after that SHALL master it. A failed run SHALL put the position on the list to revisit.

#### Scenario: Too soon to confirm
- **WHEN** a solved position is solved cleanly again the next day
- **THEN** the stage does not change and the next stage date is shown

### Requirement: Endgame syllabus by chapter

Endgame positions SHALL be grouped into chapters in syllabus order: basic mates, piece against pawn, bishop endings, bishop against knight, king and pawn, rook endings, rook against minor piece and queen against rook. Each position SHALL show its number in the whole list, and the list SHALL offer a filter by chapter. Every position SHALL have at most seven pieces and a lesson whose arrows keep the goal.

#### Scenario: Filter by chapter

- **WHEN** the user picks the "Rook and pawn against rook" chapter chip
- **THEN** only that chapter's positions are listed, each with its position number

#### Scenario: Lesson arrow keeps the result

- **WHEN** a position's lesson shows an arrow for the key move
- **THEN** the tablebase gives that move the same result as the position's goal
