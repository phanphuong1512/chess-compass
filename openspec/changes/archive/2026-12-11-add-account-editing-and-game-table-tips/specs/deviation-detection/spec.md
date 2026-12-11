## ADDED Requirements

### Requirement: The games list explains each game's repertoire status
Each row of the games list SHALL show the repertoire the game was checked against and one status: in book (with the number of moves), opponent left the book (with the move), the user left the book (with the move), or off-book. Hovering, focusing or tapping a status SHALL explain it in words, naming the move played and, when the user left the book, the prepared move. The result SHALL show each side's score and, when the platform recorded it, the user's rating change.

#### Scenario: Opponent leaves the book
- **WHEN** the opponent plays 2...c5 and the repertoire has no answer to it
- **THEN** the row reads "Opp. off-book · move 2" and its explanation names 2...c5

#### Scenario: Rating change from Lichess
- **WHEN** a Lichess game's PGN records `WhiteRatingDiff "+6"` and the user played White
- **THEN** the result shows +6
