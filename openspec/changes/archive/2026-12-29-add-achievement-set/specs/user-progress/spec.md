## ADDED Requirements

### Requirement: Achievements from the user's own records
The system SHALL compute each achievement from stored records only: training sessions (reviews
less than 30 minutes apart form one session), consecutive UTC days with a review, XP with the
leaderboard's per-card daily cap, a session of at least 5 reviews all graded Good or Easy, analysed
games in date order that stayed in the repertoire, and wins in prep against a higher-rated opponent.
Achievements SHALL award no XP.

#### Scenario: First session
- **WHEN** a user grades their first review
- **THEN** "First Steps" is unlocked with the date of that session

#### Scenario: Prep run broken
- **WHEN** a user stays in prep for two games, leaves it in the third, then stays in it for three more
- **THEN** "In the Book" (3 in a row) is unlocked on the date of the sixth game

### Requirement: Achievement unlocked dialog
The system SHALL show a dialog for each achievement that unlocks while the app is open, one at a
time, with View all and Close. Achievements already unlocked the first time this runs on a device
SHALL be marked seen without a dialog.

#### Scenario: Existing user
- **WHEN** a user with five unlocked achievements opens the new version for the first time
- **THEN** no dialog appears, and the next achievement they unlock shows one
