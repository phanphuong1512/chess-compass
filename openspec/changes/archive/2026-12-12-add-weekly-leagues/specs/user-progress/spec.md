## ADDED Requirements

### Requirement: Weekly leagues
The weekly leaderboard SHALL be played in six leagues (Bronze to Diamond, one chess piece each), replayed from stored reviews. At the end of each week the top 8 players with XP in a league SHALL move up one league and players with no XP SHALL move down one, never below Bronze. The week view SHALL list only the caller's league, mark the promotion zone, and light the leagues reached.

#### Scenario: Top of the league moves up
- **WHEN** a Bronze player ends the week among the top 8 of Bronze with XP
- **THEN** they start the next week in Silver and the Silver piece is lit for them

#### Scenario: Idle week
- **WHEN** a Silver player earns no XP in a week
- **THEN** they start the next week in Bronze

### Requirement: Leaderboard pages
The leaderboard SHALL show 30 players a page, with previous and next controls, the range shown, and a way to jump to the caller's page.

#### Scenario: Large league
- **WHEN** a league has 40 players
- **THEN** the first page lists ranks 1-30 and the second page ranks 31-40
