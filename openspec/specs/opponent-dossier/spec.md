# opponent-dossier Specification

## Purpose

Scout any Chess.com or Lichess player from their public games: openings, structures, mistakes, clock, psychology, endgames, traps and rivals, turned into a ranked plan. Built in the browser by `lib/chess/dossier/` and shown by `components/study/ScoutView.tsx`. Free and ungated.

## Requirements

### Requirement: Dossier is built from the opponent's public games
The system SHALL build an opponent dossier in the browser from the games loaded by Opponent Scout, and SHALL state the number of games every figure is based on.

#### Scenario: Dossier after loading an opponent
- **WHEN** the user loads an opponent's games in Opponent Scout and opens the Dossier tab
- **THEN** a dossier is shown with the sample size, the date range and the side split

#### Scenario: Nothing is gated
- **WHEN** any dossier section has data
- **THEN** all of its figures are shown in full, without blur, lock or plan requirement

### Requirement: Opponent Scout is reachable from the main sidebar
The system SHALL offer a "Scout" entry in the main sidebar that opens a page where the user enters a Chess.com or Lichess username, time control and sample size, and then sees the full dossier without opening a repertoire.

#### Scenario: Scout from the sidebar
- **WHEN** the user clicks "Scout" in the sidebar and scouts a username
- **THEN** the page shows the player's profile summary followed by every dossier section

#### Scenario: Add a prep line to a chosen repertoire
- **WHEN** the user adds a prep line from the sidebar scout page in Hunter mode
- **THEN** the line is added to the repertoire they picked among those of the matching colour

### Requirement: Opening exploit and avoid lists
The system SHALL list, per colour of the opponent, the openings where the opponent scores worst (exploit) and best (avoid), using score = (wins + ½ draws) / games, only for openings with at least the minimum number of games, and SHALL flag entries with fewer than 6 games as low sample.

#### Scenario: Weak opening found
- **WHEN** the opponent played an opening at least 3 times as Black and scored 20 %
- **THEN** it appears in the Black exploit list with games, W/D/L and score

### Requirement: Repeated opening errors
The system SHALL report opening positions (first 24 plies) where the opponent repeatedly played a move that lost at least 15 % win probability, or, without evaluations, a move after which they scored at most 30 % over at least 3 games.

#### Scenario: Same opening mistake twice
- **WHEN** the opponent played the same losing move from the same position in two evaluated games
- **THEN** that position, move, count and average loss are listed

### Requirement: Pawn-structure performance
The system SHALL classify each game's middlegame pawn structure, record whether the opponent owns the structure or plays against it, and report games and score per structure and role, together with the openings that led there.

#### Scenario: Carlsbad from the Black side
- **WHEN** the opponent reached a Carlsbad structure as the side without the minority attack in 4 games
- **THEN** "Carlsbad — against" is reported with 4 games, their score and the openings leading to it

### Requirement: Psychology and practical profile
The system SHALL report termination breakdown, flag rate, resignation rate and average resign move, longest loss and win streak, tilt (score after a loss vs overall), session fatigue, score by game length and score against higher- and lower-rated opponents.

#### Scenario: Tilt detected
- **WHEN** the opponent has at least 5 games started within 2 hours after a loss and scores at least 10 points below their overall score in them
- **THEN** the dossier reports a tilt score above 50 and the game plan suggests exploiting it

### Requirement: Clock and mistake analysis
The system SHALL use clock times when present to report time used in the opening and the time-trouble rate, and SHALL use per-move evaluations when present (Lichess analysis or an optional engine scan) to report mistakes per phase, the move number of the first serious mistake, conversion of winning positions and comebacks from losing ones.

#### Scenario: No evaluations
- **WHEN** none of the games carry evaluations
- **THEN** the mistake section says so and offers an engine scan of recent games

### Requirement: Endgames, traps and rivals
The system SHALL report score per endgame type, traps and early collapses (losses within 20 moves), and players the opponent met at least 3 times with the best and worst scores (prey and nemesis).

#### Scenario: Known trap
- **WHEN** a game's moves start with the line of a known trap and the opponent was the victim
- **THEN** the trap is listed with the number of times they fell for it

### Requirement: Predictability, target lines and game plan
The system SHALL compute a predictability score from 0 to 100, propose up to 3 target lines per colour that follow the opponent's most frequent moves and the best-scoring replies against them, and SHALL produce a game plan of prioritised, evidence-backed advice.

#### Scenario: Add a target line
- **WHEN** the user adds a target line from the dossier
- **THEN** its moves are added to the current repertoire through the existing add-line path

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
