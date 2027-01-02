# personal-statistics Specification

## Purpose

The Statistics page: figures computed from the user's own games and repertoires under the chosen filters.

## Requirements

### Requirement: Statistics come from the user's own games under the filters
The Statistics page SHALL count only games of the connected accounts, each once, with a known result, and SHALL apply the account, platform, colour, time control and period filters to every figure on the page. Time control SHALL default to all.

#### Scenario: Colour filter
- **WHEN** the user picks White
- **THEN** the cards, the opening table, the carriers and draggers and the rating show only games the account played as White

### Requirement: Opening names on the Statistics page
The Statistics page SHALL name each game's opening by the platform's name, else the PGN header, else the deepest named position in its first 30 plies, else the Chess.com opening URL. The opening table and the carriers and draggers SHALL list only openings with at least 3 games, and an opening's "versus average" SHALL be its score minus the user's overall score in the filtered games.

#### Scenario: Chess.com game without an Opening header
- **WHEN** a Chess.com game reaches the Najdorf
- **THEN** it is counted under the Najdorf, not under the event name

### Requirement: Repertoire figures come from a walk through the repertoire
The Statistics page SHALL walk each game through the repertoire of the user's colour and report the games where the user left it first, the games that stayed in it for at least 6 half-moves, and the average number of half-moves played in it. Reaching the end of a prepared line SHALL count as played to the end, not as the opponent leaving it.

#### Scenario: Repertoire ends
- **WHEN** a game follows the repertoire to its last prepared move
- **THEN** it counts as played to the end

### Requirement: Rating and accuracy are real
The rating figure and chart SHALL show the user's rating over the filtered games in the chosen time control, oldest to newest, from rated games when there are any, with axis labels from that data, and SHALL say so when there are fewer than 2 points. Average accuracy SHALL use the platform's accuracy, else the Lichess formula on the game's analysis; blunders per game SHALL count Lichess's blunder judgements of the user's moves over Lichess-analysed games.

#### Scenario: No rated games in a time control
- **WHEN** the user picks Bullet and has no bullet games
- **THEN** the rating shows a dash and the chart says there are not enough rated games

### Requirement: Skill profile
Statistics SHALL show a profile of the user's analysed games on six axes (opening, middlegame, endgame, tactics, conversion, stability), accuracy
in each of the three phases, the advantage conversion rate, and up to three strengths and three weaknesses with their number of games or positions and average loss of
winning chances. An axis below its minimum sample SHALL be shown as not enough data.

#### Scenario: Few analysed games
- **WHEN** no game has evaluations
- **THEN** the panel offers to analyse recent games on the device and shows no numbers

#### Scenario: Weakness to practice
- **WHEN** a weakness is listed
- **THEN** it leads to the user's own positions of that kind in Mistake review
