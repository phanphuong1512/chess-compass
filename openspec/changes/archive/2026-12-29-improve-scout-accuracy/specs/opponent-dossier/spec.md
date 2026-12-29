## MODIFIED Requirements

### Requirement: Opening exploit and avoid lists
The system SHALL list, per colour of the opponent, the opening families that are a weak spot (exploit) and a strength (avoid) under the shared opening rule, using score = (wins + ½ draws) / games, only for openings with at least the minimum number of games, and SHALL flag entries with fewer than 6 games as low sample. The lists SHALL be ordered by the score shrunk toward the opponent's average score with that colour by 4 imaginary games, and SHALL show the raw score.

#### Scenario: Weak opening found
- **WHEN** the opponent played an opening at least 3 times as Black and scored 20 %
- **THEN** it appears in the Black exploit list with games, W/D/L and score

#### Scenario: Small sample does not jump the queue
- **WHEN** one opening scored 0 % in 2 games and another 20 % in 12 games, with a minimum of 2 games
- **THEN** the 12-game opening is listed first

#### Scenario: Strong player with no outlier
- **WHEN** the opponent scores 95% as White and every White opening is within 10 points of it
- **THEN** the White avoid list is empty

### Requirement: Repeated opening errors
The system SHALL report opening positions (first 24 plies) where the opponent repeatedly played a move judged a mistake or blunder on the Lichess scale (a loss of at least 10 win% points, or Lichess's own judgement), or, without evaluations, a move after which they scored at most 30 % over at least 3 games.

#### Scenario: Same opening mistake twice
- **WHEN** the opponent played the same losing move from the same position in two evaluated games
- **THEN** that position, move, count and average loss are listed

### Requirement: Clock and mistake analysis
The system SHALL use clock times when present to report time used in the opening and the time-trouble rate, counting a player's first move as taking no time, and SHALL use per-move evaluations when present (Lichess analysis or an optional engine scan) to report mistakes per phase, the move number of the first serious mistake, conversion of winning positions and comebacks from losing ones.

#### Scenario: No evaluations
- **WHEN** none of the games carry evaluations
- **THEN** the mistake section says so and offers an engine scan of recent games

### Requirement: Endgames, traps and rivals
The system SHALL report score per endgame type, traps and early collapses (losses within 20 moves), and players the opponent met at least 3 times with the best and worst scores (prey and nemesis), ordered by score shrunk toward 50 % by 4 imaginary games. Unregistered ("Anonymous") players SHALL NOT be counted as rivals.

#### Scenario: Known trap
- **WHEN** a game's moves start with the line of a known trap and the opponent was the victim
- **THEN** the trap is listed with the number of times they fell for it

## ADDED Requirements

### Requirement: Moves are judged as on Lichess
The system SHALL use the platform's own judgement of a move when the export carries one, and otherwise SHALL judge inaccuracy, mistake and blunder at a drop of 5, 10 and 15 win% points for the mover, counting a mate as ±1000 centipawns and applying Lichess's rules for allowing or losing a forced mate.

#### Scenario: Lichess judged the move
- **WHEN** a Lichess game's analysis marks a move as a blunder
- **THEN** the dossier counts it as a blunder, whatever the threshold would say

#### Scenario: Engine-scanned game
- **WHEN** a move without a platform judgement drops the mover's winning chances by 12 points
- **THEN** it is counted as a mistake

### Requirement: Game phases follow the Lichess divider
The system SHALL start the middlegame at the first position with at most 10 queens, rooks, bishops and knights, a back rank holding fewer than 4 of its own pieces, or mixedness above 150, and the endgame at the first position with at most 6 of those pieces; a move belongs to the phase of the position it is played from.

#### Scenario: Early queen trade
- **WHEN** queens and two pairs of minor pieces are traded by move 12, leaving 6 pieces
- **THEN** the moves from that position on count as endgame moves

### Requirement: Accuracy without platform accuracy
The system SHALL use the platform's accuracy for a game when given, and otherwise the Lichess accuracy formula on the game's evaluations when at least 80 % of the player's moves are evaluated.

#### Scenario: Engine-scanned Chess.com game
- **WHEN** a Chess.com game has no accuracy but was fully evaluated by the engine scan
- **THEN** its accuracy is computed and counted in the average accuracy

### Requirement: Only finished standard games are analysed
The system SHALL analyse only finished games of standard chess from the standard start position between two people: Lichess games that were aborted, never started or never finished, Chess960 and other variants, From Position and custom starts, games against the Lichess AI, and games without a known result SHALL be left out. A finished game without a winner SHALL count as a draw.

#### Scenario: Aborted game
- **WHEN** the opponent's Lichess history holds an aborted game
- **THEN** it is not counted as a draw or analysed at all

#### Scenario: Chess960 game
- **WHEN** a Chess.com game has rules chess960
- **THEN** it is left out of the sample

### Requirement: Opening names and ratings are the most precise available
The system SHALL name a game's opening by the platform's name when given, else by the deepest named position in its first 30 plies, else by the Chess.com opening URL. The latest rating SHALL be the Lichess profile rating of the player's main time control, or on Chess.com the rating in the newest rated game of that time control.

#### Scenario: Najdorf on Chess.com
- **WHEN** a Chess.com game reaches the Najdorf after 5...a6
- **THEN** its opening is the Najdorf, not "Sicilian Defense"
