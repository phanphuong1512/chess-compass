## ADDED Requirements

### Requirement: Endgame syllabus by chapter

Endgame positions SHALL be grouped into chapters in syllabus order: basic mates, piece against pawn, bishop endings, bishop against knight, king and pawn, rook endings, rook against minor piece and queen against rook. Each position SHALL show its number in the whole list, and the list SHALL offer a filter by chapter. Every position SHALL have at most seven pieces and a lesson whose arrows keep the goal.

#### Scenario: Filter by chapter

- **WHEN** the user picks the "Rook and pawn against rook" chapter chip
- **THEN** only that chapter's positions are listed, each with its position number

#### Scenario: Lesson arrow keeps the result

- **WHEN** a position's lesson shows an arrow for the key move
- **THEN** the tablebase gives that move the same result as the position's goal
