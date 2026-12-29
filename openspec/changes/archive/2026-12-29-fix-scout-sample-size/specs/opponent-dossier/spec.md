## MODIFIED Requirements

### Requirement: Scout filters
The system SHALL offer filters for time control (Bullet, Blitz, Rapid, Classical, Daily), game type (All, Rated, Casual) and period (1, 3 or 6 months, 1 or 2 years, all, or a custom date range), defaulting to every time control, all game types and the last 6 months, with Reset and Apply. The filters SHALL be remembered, and the sample SHALL contain only games that match them.

#### Scenario: Defaults
- **WHEN** the user opens the filters for the first time
- **THEN** every time control is ticked, game type is All and period is 6 months

#### Scenario: Apply on a loaded report
- **WHEN** the user changes the filters on a loaded report and applies them
- **THEN** the player's games are downloaded again with those filters and the card states the new period and game count

#### Scenario: Invalid range
- **WHEN** the custom start date is after the end date, or no time control is ticked
- **THEN** the filters cannot be applied and the reason is shown

## ADDED Requirements

### Requirement: The period decides the sample
The system SHALL download every game of the scouted player that matches the filters, up to a game limit the user picks (100, 500, 2,000 or All, default All; All stops at a 5,000-game safety cap), and SHALL say on the report when the limit left older games of the period out.

#### Scenario: Two years, no limit
- **WHEN** the user scouts a player over the last 2 years with the limit set to All
- **THEN** every finished standard game of those 2 years is in the sample, not a fixed number

#### Scenario: Limit reached
- **WHEN** the period holds more matching games than the chosen limit
- **THEN** the sample holds the newest games up to the limit and the report says only the newest games are included

### Requirement: Downloads are complete or fail loudly
When the platform rate-limits or fails on part of the download, the system SHALL retry it, and if it still fails SHALL stop with an error that names the missing month instead of building a report from part of the games. While games download the page SHALL show how many have arrived.

#### Scenario: Chess.com month rate-limited
- **WHEN** Chess.com answers 429 for one monthly archive and then serves it
- **THEN** the month's games are in the sample
