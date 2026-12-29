# user-progress Specification

## Purpose

How a signed-in user sees their own progress: level and XP on the account card, and the profile page with streaks, a review heatmap and achievements, all computed from stored reviews.

## Requirements

### Requirement: Account card shows level and XP
The sidebar SHALL show a signed-in user an account card with their avatar, public leaderboard name,
level, total XP and progress toward the next level, all computed from their stored drill reviews.
Opening the card SHALL show a menu with My profile, the public-name editor, a dark-mode switch,
the language choice and Sign out.

#### Scenario: Signed-in user opens the account menu
- **WHEN** a signed-in user clicks the account card
- **THEN** a menu opens above it with My profile, the name editor, the dark-mode switch, the language choice and Sign out

### Requirement: Profile page
The system SHALL provide `/profile`, which shows a signed-in user their name, level with progress,
weekly rank, total XP, current streak, best streak, a heatmap of drill reviews per day for the last
year, and their achievements. Signed-out visitors SHALL see a sign-in prompt instead.

#### Scenario: User with reviews opens the profile
- **WHEN** a signed-in user with graded reviews opens `/profile`
- **THEN** each day with reviews in the last year is shaded by its review count and the chips show their rank, XP and streaks

#### Scenario: Best streak
- **WHEN** a user reviewed on 3 consecutive days in the past and has no current streak
- **THEN** the best streak chip shows 3 days and the current streak chip shows 0 days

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

### Requirement: Streak card after the day's first review
The workspace SHALL show a streak card in the bottom-right corner once a day after the first review of the day, with the current streak, the last seven days (today last, reviewed days ticked) and the best streak, counted by the leaderboard's UTC-day rule. In the evening, when a streak would be lost without a review today, it SHALL show once a reminder to keep it. The card SHALL hide itself after a few seconds or when closed.

#### Scenario: First review of the day
- **WHEN** a user with reviews on the three previous days finishes a review today
- **THEN** the card reads "Streak of 4 days" with the last four days ticked, and it does not appear again that day

### Requirement: Leaderboard identity
The leaderboard and the account card SHALL show each player under the name they typed, or else their Google name, and with the animal avatar they picked, or else their Google picture (https from googleusercontent.com only), or else their initial. Emails and user ids SHALL NOT leave the server. Names given out at random before this change SHALL give way to the Google name.

#### Scenario: Player who changed nothing
- **WHEN** a player who never typed a name or picked an avatar appears on the leaderboard
- **THEN** their Google name and Google picture are shown

#### Scenario: Old random name
- **WHEN** a player still has a name like QuietKnight000 from the old random names
- **THEN** their Google name is shown instead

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

### Requirement: Corner notices share one style
Every notice in the bottom-right corner (action results, saving progress, streak, feedback prompt) SHALL use
one shared layout and SHALL stack in one column above the feedback button without overlapping. A notice that
closes by itself SHALL stay open while it is hovered or focused.

#### Scenario: Two notices at once
- **WHEN** an error notice and the feedback prompt are both open
- **THEN** both are fully visible, one above the other, with the same width, radius, icon tile and close button

### Requirement: Weekly leaderboard from real reviews
The system SHALL rank signed-in users by XP earned this week, computed on the server from their review logs: 10 XP per review, at most 3 reviews counted per card per UTC day, weeks starting Monday 00:00 UTC, logs dated in the future ignored. It SHALL show rank, public name, level (one per 1,000 total XP), streak of consecutive review days and weekly XP, and SHALL NOT include made-up players.

#### Scenario: Repeated reviews of one card
- **WHEN** a user reviews the same card 5 times on one UTC day
- **THEN** 30 XP is counted for that card that day

#### Scenario: No other players
- **WHEN** the user is the only signed-in user
- **THEN** the leaderboard lists only that user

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

### Requirement: Earned XP is kept
XP SHALL be counted from the reviews made each day (at most three per card per UTC day) and SHALL stay
earned when the repertoire or the moves those reviews came from are deleted.

#### Scenario: Deleting a reviewed repertoire
- **WHEN** a user who earned 120 XP this week reviewing a repertoire deletes it
- **THEN** their weekly and total XP on the leaderboard are unchanged
