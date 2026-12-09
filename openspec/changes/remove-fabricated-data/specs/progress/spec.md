## ADDED Requirements

### Requirement: Weekly leaderboard from real reviews
The system SHALL rank signed-in users by XP earned this week, computed on the server from their review logs: 10 XP per review, at most 3 reviews counted per card per UTC day, weeks starting Monday 00:00 UTC, logs dated in the future ignored. It SHALL show rank, public name, level (one per 1,000 total XP), streak of consecutive review days and weekly XP, and SHALL NOT include made-up players.

#### Scenario: Repeated reviews of one card
- **WHEN** a user reviews the same card 5 times on one UTC day
- **THEN** 30 XP is counted for that card that day

#### Scenario: No other players
- **WHEN** the user is the only signed-in user
- **THEN** the leaderboard lists only that user

### Requirement: Every signed-in user is on the leaderboard under a public name
Every user who signs in with Google SHALL get a random public name (such as "QuietBishop427") and appear on the leaderboard under it, with no step to join. The user SHALL be able to change the name in the account menu to 3–20 letters, digits, `_` or `-`; no two accounts may hold the same name, regardless of case. No email, Google name, picture or user id of another user is sent to the client.

#### Scenario: First sign-in
- **WHEN** a user signs in with Google for the first time
- **THEN** they are listed on the leaderboard under a random name no other account has

#### Scenario: Name taken
- **WHEN** a user tries to change their name to one another account has in different case
- **THEN** the change is refused with "That name is taken."

### Requirement: Achievements reflect the user's data
Achievements SHALL be computed from the user's repertoires, cards, review logs, games and deviations, each showing progress and, once earned, the date it was earned.

#### Scenario: Earned date
- **WHEN** the 25th review was logged on 3 March
- **THEN** the 25-reviews achievement shows 3 March as its date
