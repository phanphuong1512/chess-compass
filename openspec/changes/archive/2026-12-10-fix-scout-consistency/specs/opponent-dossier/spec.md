## ADDED Requirements

### Requirement: One rule per judgement
The system SHALL judge each figure of the Scout report with one rule shared by every part that shows it (headline, verdicts, conclusions, opening lists, plan, player card, radar, dossier modal), so that no two parts contradict each other.

#### Scenario: Plan and verdict agree
- **WHEN** the plan says to play on the clock because they lose on time
- **THEN** the clock verdict is a leak, not a strength

#### Scenario: Endgame plan follows the endgame verdict
- **WHEN** they score 91% in endgames and 92% overall
- **THEN** the endgame verdict is average and the plan has no endgame item

#### Scenario: One family, one name
- **WHEN** games reach a Caro-Kann line that the ECO table does not name
- **THEN** it is counted in the "Caro-Kann Defense" family, not in a separate "Caro-Kann" family

### Requirement: Weak and strong openings
An opening family SHALL be a weak spot when, with at least the minimum number of games, it scores at least 10 points under the player's score with that colour or under 40%, and a strength when it scores at least 10 points over it. The openings section SHALL open on the colour the headline talks about.

#### Scenario: Weak opening on the other colour
- **WHEN** the headline names the opening as a weak spot because of an opening they play as Black
- **THEN** the openings section opens on Black and lists that opening, and on White it says there is none and offers to show Black

## MODIFIED Requirements

### Requirement: Opening exploit and avoid lists
The system SHALL list, per colour of the opponent, the opening families that are a weak spot (exploit) and a strength (avoid) under the shared opening rule, using score = (wins + ½ draws) / games, only for openings with at least the minimum number of games, and SHALL flag entries with fewer than 6 games as low sample.

#### Scenario: Weak opening found
- **WHEN** the opponent played an opening at least 3 times as Black and scored 20 %
- **THEN** it appears in the Black exploit list with games, W/D/L and score

#### Scenario: Strong player with no outlier
- **WHEN** the opponent scores 95% as White and every White opening is within 10 points of it
- **THEN** the White avoid list is empty

### Requirement: Psychology and practical profile
The system SHALL report termination breakdown, flag rate, resignation rate and average resign move, longest loss and win streak, tilt (score after a loss vs overall), session fatigue, score by game length and score against higher- and lower-rated opponents. Losing on time SHALL count as a pattern only from 3 losses on time making more than 15% of losses.

#### Scenario: Tilt detected
- **WHEN** the opponent has at least 8 games started within 2 hours after a loss and scores at least 8 points below their overall score in them
- **THEN** the nerves verdict is a leak, the tilt score is at least 66 and the game plan suggests exploiting it

#### Scenario: Too few time losses
- **WHEN** 2 of their 7 losses were on time
- **THEN** the report does not say they lose on time and the plan has no clock item for it
