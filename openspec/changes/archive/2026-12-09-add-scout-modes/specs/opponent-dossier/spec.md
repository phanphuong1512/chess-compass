## MODIFIED Requirements

### Requirement: Opponent Scout is reachable from the main sidebar
The system SHALL offer a "Scout" entry in the main sidebar that opens a page where the user enters a Chess.com or Lichess username, time control and sample size, and then sees the full dossier without opening a repertoire.

#### Scenario: Scout from the sidebar
- **WHEN** the user clicks "Scout" in the sidebar and scouts a username
- **THEN** the page shows the player's profile summary followed by every dossier section

#### Scenario: Add a prep line to a chosen repertoire
- **WHEN** the user adds a prep line from the sidebar scout page in Hunter mode
- **THEN** the line is added to the repertoire they picked among those of the matching colour

## ADDED Requirements

### Requirement: Hunter mode and Self-analysis
The system SHALL let the user read the same dossier in Hunter mode (preparing against the scouted player) or Self-analysis (the scouted player is the user), SHALL remember the last choice, and SHALL switch to Self-analysis when the scouted username equals the user's own username on that platform.

#### Scenario: Scouting yourself
- **WHEN** the user's own username is set and they scout that same username
- **THEN** the dossier opens in Self-analysis, worded in the second person, with an improvement plan instead of a game plan

#### Scenario: Switching mode
- **WHEN** the user switches from Hunter mode to Self-analysis on a loaded dossier
- **THEN** the wording, plan and section labels change and every figure stays the same

### Requirement: Results are coloured from the scouted player's side
The system SHALL colour the scouted player's wins green, draws grey and losses red in every result bar, score and verdict, in both modes.

#### Scenario: Opponent who wins a lot
- **WHEN** the scouted player scores 70% in an opening
- **THEN** the score and most of its bar are green, and the wording explains what it means for the reader

### Requirement: Plain-language conclusions
The system SHALL state above the figures what they mean: a one-sentence headline, a verdict of strength, average, leak or no data for openings, accuracy, clock, nerves and endgames, and a short list of conclusions at the top of each dossier section, each with the figures it rests on. A verdict without enough data SHALL be shown as no data.

#### Scenario: Time trouble costs points
- **WHEN** the scouted player is in time trouble in 30% of games and scores 12 points less in them
- **THEN** the clock verdict is a leak and the clock section says that time trouble costs them points, with both scores

#### Scenario: No engine evaluations
- **WHEN** no game in the sample has evaluations
- **THEN** the accuracy verdict is no data and the mistakes section offers the engine scan
