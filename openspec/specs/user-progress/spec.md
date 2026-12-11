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
