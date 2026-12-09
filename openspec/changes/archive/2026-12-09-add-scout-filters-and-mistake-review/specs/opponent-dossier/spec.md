## MODIFIED Requirements

### Requirement: Opponent Scout is reachable from the main sidebar
The system SHALL offer a "Scout" entry in the main sidebar that opens a page where the user enters a Chess.com or Lichess username and optional filters, and then sees the full report without opening a repertoire.

#### Scenario: Scout from the sidebar
- **WHEN** the user clicks "Scout" in the sidebar and scouts a username
- **THEN** the page shows the player card and predictability followed by every report section

#### Scenario: Add a prep line to a chosen repertoire
- **WHEN** the user adds a prep line from the scout page in Hunter mode
- **THEN** the line is added to the repertoire they picked among those of the matching colour

### Requirement: Hunter mode and Self-analysis
The system SHALL let the user read the same report in Hunter mode (preparing against the scouted player) or Self-analysis (the scouted player is the user) through vertical tabs beside the report, shown only once games are loaded. It SHALL remember the last choice, and SHALL switch to Self-analysis when the scouted username equals the user's own username on that platform.

#### Scenario: Choice comes after the name
- **WHEN** the user opens Scout before loading any games
- **THEN** the search form has no mode choice, and the mode tabs appear beside the report after the games load

#### Scenario: Scouting yourself
- **WHEN** the user's own username is set and they scout that same username
- **THEN** the report opens in Self-analysis, worded in the second person, with an improvement plan instead of a game plan

#### Scenario: Switching mode
- **WHEN** the user switches from Hunter mode to Self-analysis on a loaded report
- **THEN** the wording, plan and section labels change and every figure stays the same

## ADDED Requirements

### Requirement: Scout filters
The system SHALL offer filters for time control (Bullet, Blitz, Rapid, Classical, Daily), game type (All, Rated, Casual) and period (1, 3 or 6 months, all, or a custom date range), defaulting to every time control, all game types and the last 6 months, with Reset and Apply. The filters SHALL be remembered, and the sample SHALL contain only games that match them.

#### Scenario: Defaults
- **WHEN** the user opens the filters for the first time
- **THEN** every time control is ticked, game type is All and period is 6 months

#### Scenario: Apply on a loaded report
- **WHEN** the user changes the filters on a loaded report and applies them
- **THEN** the player's games are downloaded again with those filters and the card states the new period and game count

#### Scenario: Invalid range
- **WHEN** the custom start date is after the end date, or no time control is ticked
- **THEN** the filters cannot be applied and the reason is shown

### Requirement: Report section order
The system SHALL show the Scout report in this order: player card with overall, attack, defence, time and mind scores, archetype, ratings by time control and record, beside predictability; the mode section with leaks, strengths and openings by family; the plan; frequent rivals; head to head; psychology beside recent games; time management; mistakes; gambits and traps; endgames; repertoire. Every section SHALL be shown in full, without blur, lock or plan requirement.

#### Scenario: Score without data
- **WHEN** the games cannot support one of the card scores (for example no clock data)
- **THEN** that score is shown as "–" and its tooltip says why

### Requirement: Rival detail
The system SHALL list every opponent met at least twice with games, main opening, result bar and score, SHALL pick a nemesis and a favourite prey among opponents met at least three times, and SHALL open, for any rival, a detail view with the head-to-head score, win rate, current streak, average game length, recent form and first moves by colour.

#### Scenario: Open a rival
- **WHEN** the user opens a rival in the head-to-head table
- **THEN** the detail view shows the score between them, the form newest first and the first-move table for the chosen colour

### Requirement: Endgames by material class
The system SHALL group the scouted player's endgames by the material once the exchanges settle into named classes (such as rook endings, R+Bishop vs R+Knight, opposite-colour bishops, exchange up or down, a piece up or down), and SHALL show the strongest and weakest class, the share of games reaching an endgame and each class's result split.

#### Scenario: Opposite-colour bishops
- **WHEN** an endgame has one bishop each on different square colours and nothing else but pawns
- **THEN** it is counted under opposite-colour bishops
