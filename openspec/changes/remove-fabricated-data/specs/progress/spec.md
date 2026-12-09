## ADDED Requirements

### Requirement: Weekly leaderboard from real reviews
The system SHALL rank users who joined the leaderboard by XP earned this week, computed on the server from their review logs: 10 XP per review, at most 3 reviews counted per card per UTC day, weeks starting Monday 00:00 UTC, logs dated in the future ignored. It SHALL show rank, public name, level (one per 1,000 total XP), streak of consecutive review days and weekly XP, and SHALL NOT include made-up players.

#### Scenario: Repeated reviews of one card
- **WHEN** a user reviews the same card 5 times on one UTC day
- **THEN** 30 XP is counted for that card that day

#### Scenario: No other players
- **WHEN** the user is the only one who joined
- **THEN** the leaderboard lists only that user

### Requirement: Joining the leaderboard is opt-in
A user SHALL appear only after choosing a public name of 3–20 letters, digits, `_` or `-`, unique without regard to case, and SHALL be able to leave. No email, Google name or picture is shown.

#### Scenario: Name taken
- **WHEN** a user picks a name another user has in different case
- **THEN** the name is refused

### Requirement: Achievements reflect the user's data
Achievements SHALL be computed from the user's repertoires, cards, review logs, games and deviations, each showing progress and, once earned, the date it was earned.

#### Scenario: Earned date
- **WHEN** the 25th review was logged on 3 March
- **THEN** the 25-reviews achievement shows 3 March as its date
