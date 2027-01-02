## ADDED Requirements
### Requirement: Mistakes return on a schedule
A mistake the user has tried in Mistake review SHALL be scheduled with the user's spaced-repetition settings: solved without help moves it forward, solved after
a wrong try or a hint repeats the step, and showing the solution resets it. Due mistakes SHALL be playable without loading any account, and their number SHALL be shown on the dashboard and in Mistake review.

#### Scenario: Solved at once
- **WHEN** the user solves a mistake on the first try with the default settings
- **THEN** it comes back the next day, then after 3, 7, 14 and 30 days

#### Scenario: Due mistakes
- **WHEN** 4 mistakes are due
- **THEN** Mistake review offers them first, with no account to choose

### Requirement: Mistake themes
Each mistake SHALL carry a theme read from the position (for example a hanging piece, a missed mate or a rook ending), and the list SHALL be filterable by theme.

#### Scenario: Filter by theme
- **WHEN** the user picks the theme "Hanging piece"
- **THEN** only mistakes of that theme are shown
