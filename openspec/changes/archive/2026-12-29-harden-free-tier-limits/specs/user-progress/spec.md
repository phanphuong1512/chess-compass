## ADDED Requirements

### Requirement: Earned XP is kept
XP SHALL be counted from the reviews made each day (at most three per card per UTC day) and SHALL stay
earned when the repertoire or the moves those reviews came from are deleted.

#### Scenario: Deleting a reviewed repertoire
- **WHEN** a user who earned 120 XP this week reviewing a repertoire deletes it
- **THEN** their weekly and total XP on the leaderboard are unchanged
