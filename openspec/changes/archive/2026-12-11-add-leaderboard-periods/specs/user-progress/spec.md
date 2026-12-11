## ADDED Requirements

### Requirement: Leaderboard periods
The leaderboard SHALL rank players by XP earned in the chosen period: this week (from Monday
00:00 UTC), this month (from the 1st, 00:00 UTC) or all time. Players with XP in the period SHALL
take the top three podium places; a side card SHALL show the signed-in user's rank in the period,
or say they are not ranked yet when they have no XP in it.

#### Scenario: Switching to all time
- **WHEN** a signed-in user picks All-time
- **THEN** players are ordered by total XP and the side card shows the user's all-time rank

#### Scenario: No XP this week
- **WHEN** the user has no reviews since Monday 00:00 UTC
- **THEN** the side card says Not ranked yet and how much XP is left to the next level
