## MODIFIED Requirements

### Requirement: Opponent Scout is reachable from the main sidebar
The system SHALL offer a "Scout" entry in the main sidebar (Vietnamese: "Phân tích đối thủ") that opens a page where the user enters a Chess.com or Lichess username and optional filters, and then sees the full report without opening a repertoire.

#### Scenario: Scout from the sidebar
- **WHEN** the user clicks "Scout" in the sidebar and scouts a username
- **THEN** the page shows the player card and predictability followed by every report section

#### Scenario: Add a prep line to a chosen repertoire
- **WHEN** the user adds a prep line from the scout page
- **THEN** the line is added to the repertoire they picked among those of the matching colour

### Requirement: Results are coloured from the scouted player's side
The system SHALL colour the scouted player's wins green, draws grey and losses red in every result bar, score and verdict.

#### Scenario: Opponent who wins a lot
- **WHEN** the scouted player scores 70% in an opening
- **THEN** the score and most of its bar are green, and the wording explains what it means for the reader

## ADDED Requirements

### Requirement: One report about the scouted player
The system SHALL show a single report for any scouted account, the user's own included, worded in the third person about the scouted player, with a game plan for playing against them. It SHALL NOT offer a choice of reading mode.

#### Scenario: Scouting your own account
- **WHEN** the user scouts their own username
- **THEN** the same report is shown, worded about that account in the third person, with no mode tabs

## REMOVED Requirements

### Requirement: Hunter mode and Self-analysis
**Reason**: Both modes showed the same figures with the wording switched between "you" and "they"; the owner asked for one report.
**Migration**: None. The stored `cc_scout_mode` choice is ignored.
