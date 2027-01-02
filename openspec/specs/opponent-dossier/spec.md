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
The system SHALL offer a "Scout" entry in the main sidebar (Vietnamese: "Phân tích đối thủ") that opens a page where the user enters a Chess.com or Lichess username and optional filters, and then sees the full report without opening a repertoire.

#### Scenario: Scout from the sidebar
- **WHEN** the user clicks "Scout" in the sidebar and scouts a username
- **THEN** the page shows the player card and predictability followed by every report section

#### Scenario: Add a prep line to a chosen repertoire
- **WHEN** the user adds a prep line from the scout page
- **THEN** the line is added to the repertoire they picked among those of the matching colour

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

### Requirement: Pawn-structure performance
The system SHALL classify each game's middlegame pawn structure, record whether the opponent owns the structure or plays against it, and report games and score per structure and role, together with the openings that led there.

#### Scenario: Carlsbad from the Black side
- **WHEN** the opponent reached a Carlsbad structure as the side without the minority attack in 4 games
- **THEN** "Carlsbad — against" is reported with 4 games, their score and the openings leading to it

### Requirement: Psychology and practical profile
The system SHALL report termination breakdown, flag rate, resignation rate and average resign move, longest loss and win streak, tilt (score after a loss vs overall), session fatigue, score by game length and score against higher- and lower-rated opponents. Losing on time SHALL count as a pattern only from 3 losses on time making more than 15% of losses.

#### Scenario: Tilt detected
- **WHEN** the opponent has at least 8 games started within 2 hours after a loss and scores at least 8 points below their overall score in them
- **THEN** the nerves verdict is a leak, the tilt score is at least 66 and the game plan suggests exploiting it

#### Scenario: Too few time losses
- **WHEN** 2 of their 7 losses were on time
- **THEN** the report does not say they lose on time and the plan has no clock item for it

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

### Requirement: Predictability, target lines and game plan
The system SHALL compute a predictability score from 0 to 100, propose up to 3 target lines per colour that follow the opponent's most frequent moves and the best-scoring replies against them, and SHALL produce a game plan of prioritised, evidence-backed advice.

#### Scenario: Add a target line
- **WHEN** the user adds a target line from the dossier
- **THEN** its moves are added to the current repertoire through the existing add-line path

### Requirement: Results are coloured from the scouted player's side
The system SHALL colour the scouted player's wins green, draws grey and losses red in every result bar, score and verdict.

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

### Requirement: One report about the scouted player
The system SHALL show a single report for any scouted account, the user's own included, worded in the third person about the scouted player, with a game plan for playing against them. It SHALL NOT offer a choice of reading mode.

#### Scenario: Scouting your own account
- **WHEN** the user scouts their own username
- **THEN** the same report is shown, worded about that account in the third person, with no mode tabs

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

### Requirement: Scores display explicit points or scale units
Result bars and player card scores SHALL display concrete points (`points/games`) or explicit `/100` scale units alongside percentages so players can distinguish score, win rate, and 0–100 ratings at a glance.

#### Scenario: Viewing result bar
- **WHEN** a result bar renders wins, draws, and losses
- **THEN** it shows concrete chess points out of total games alongside the score percentage

### Requirement: Deeper Scout sections need sign-in
The system SHALL show a signed-out visitor the Openings section of a Scout report in full, and SHALL render every later section (plan, rivals, psychology, time, mistakes, gambits, endgames, repertoire) as a blurred, non-interactive preview with a Sign in with Google prompt; those sections' nav entries SHALL carry a lock icon. Signed-in users see every section.

#### Scenario: Guest scouts an opponent
- **WHEN** a visitor without a session scouts a player
- **THEN** the Openings section is readable and the other sections are blurred behind a sign-in prompt

#### Scenario: Signed-in user scouts an opponent
- **WHEN** a signed-in user scouts a player
- **THEN** every section is shown without blur

### Requirement: A player can be scouted across several accounts
Scouting SHALL accept up to 10 accounts (Chess.com or Lichess, in any mix) for one player, download them in parallel, and build one report from their pooled games, counting a game that appears in two accounts once. An account that cannot be loaded SHALL be named in a message and left out; the report SHALL fail only when no account loads.

#### Scenario: Chess.com and Lichess accounts together
- **WHEN** the user scouts `alice` on Chess.com and `alice` on Lichess
- **THEN** the report covers the games of both accounts and shows both platform marks

#### Scenario: One account does not exist
- **WHEN** one of three accounts is not found
- **THEN** the report is built from the other two and a message names the missing account

#### Scenario: Refresh a pooled report
- **WHEN** the user refreshes a report built from several accounts
- **THEN** every account is downloaded again with the same filters

### Requirement: Entered accounts are checked before they are trusted
When the user commits a username (Enter, leaving the field, or switching platform), the system SHALL ask the platform whether the account exists, show a spinner while asking, a tick when it exists and a not-found message when it does not, and SHALL leave accounts known not to exist out of the download. A failed check (offline, rate limit) SHALL NOT block the account.

#### Scenario: Name typed but not committed
- **WHEN** the user is still typing a username
- **THEN** no spinner and no tick is shown

#### Scenario: Account exists
- **WHEN** the user presses Enter after typing an existing Chess.com username
- **THEN** a spinner shows on the Chess.com tile and the field, then a tick replaces it

#### Scenario: Account does not exist
- **WHEN** the platform answers that the account does not exist
- **THEN** the tile and field show an alert, a message names the account, and the account is not downloaded

### Requirement: A PGN file can be a source of games
Scout and Mistake review SHALL accept a PGN file (picked, dropped, or pasted; at most 5 MB) as a source next to online accounts. The user SHALL pick the player in the file, listed by number of games; every finished game of that player SHALL be used, without the online filters, and pooled with the games of any online accounts.

#### Scenario: Scout from a club PGN
- **WHEN** the user loads a PGN of 12 club games and picks "Ann"
- **THEN** the report is built from Ann's games in the file and says the source is PGN

#### Scenario: PGN without finished games
- **WHEN** the file has no game with a result
- **THEN** a message says no finished games were found and nothing is loaded

### Requirement: Scout filters are visible on the form
The Scout form SHALL show the time controls as tiles that can each be switched on or off, the period, the game limit and a "Rated games only" option without opening a panel.

#### Scenario: Pick two time controls
- **WHEN** the user switches off every time control except Rapid and Classical
- **THEN** only rapid and classical games are downloaded

### Requirement: The accounts of a report can be edited in place
A Scout report SHALL offer an Accounts control listing the accounts it was built from. In it the user SHALL be able to remove accounts and add accounts (an account confirmed not to exist is refused), and then analyse again once with the same filters, without returning to the search form.

#### Scenario: Add an account to a report
- **WHEN** a report covers `alice` and the user adds `bobby` in Accounts and chooses Analyse again
- **THEN** the report is rebuilt from the games of both accounts

#### Scenario: A name that does not exist
- **WHEN** the user adds a Lichess name that Lichess reports as missing
- **THEN** it is not added and a message says no such account exists

### Requirement: A Lichess broadcast can be a source of games
Scouting and Mistake review SHALL accept a link to a Lichess broadcast, either to a tournament or to one of its rounds. The system SHALL download the finished games of every round of that tournament and let the user pick the player whose games are used, as with a PGN file. A link that is not a Lichess broadcast SHALL be refused with a message.

#### Scenario: Round link
- **WHEN** the user pastes the link to round 3 of a tournament and picks Carlsen
- **THEN** the report covers Carlsen's finished games from every round of that tournament

#### Scenario: Not a broadcast link
- **WHEN** the user pastes a link to a Lichess study
- **THEN** nothing is downloaded and a message asks for a broadcast link

### Requirement: The source form keeps its layout
Switching between the source tiles SHALL NOT move the filters or the submit button. The account form, its filters and its submit button SHALL fit a 1366×768 screen without scrolling.

#### Scenario: Switch from Chess.com to PGN file
- **WHEN** the user switches from the Chess.com tile to the PGN file tile
- **THEN** the filters and the submit button stay where they were

### Requirement: A report can use some of its accounts
The Accounts control SHALL let the user tick which listed accounts and files to use, or tick all of them at once. Analyse again SHALL use only the ticked ones, and unticked accounts SHALL stay listed when the control is reopened in the same browser tab.

#### Scenario: Use only some accounts
- **WHEN** a report covers `alice` and `bobby` and the user unticks `alice` and chooses Analyse again
- **THEN** the report is rebuilt from `bobby` alone, and reopening Accounts still lists `alice`, unticked

#### Scenario: Select all
- **WHEN** some listed accounts are unticked and the user ticks All accounts
- **THEN** every listed account and file is ticked

### Requirement: Twin game setup
Before a Twin game the user SHALL choose a side (White, Random or Black; a side the player never played is disabled) and a strength from 300 Elo below to 300 Elo above the player's level in 100 Elo steps. At their real level the Twin SHALL use the errors measured from their games; at another strength it SHALL use the error model for that rating. The Twin banner SHALL be shown as the bottom strip of the report's player card.

#### Scenario: A stronger Twin
- **WHEN** the user picks Black and +200 and starts the game
- **THEN** the user plays Black against a Twin that plays their openings and then errs like a player rated 200 above them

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

### Requirement: Play against a scouted player's Twin
For a scouting report the system SHALL offer a game against a bot built from the sample. In a position
the player reached in the sample it SHALL play one of their moves there, with probability proportional
to the games. The game SHALL be available only to accounts without free-plan limits.

#### Scenario: Book move
- **WHEN** the bot is to move in a position where the player chose 1.e4 in 9 games and 1.d4 in 1
- **THEN** it plays 1.e4 about nine times in ten and says the move comes from their games

#### Scenario: Free account
- **WHEN** an account with free-plan limits opens a scouting report
- **THEN** the banner links to the pricing page instead of starting a game

### Requirement: The Twin plays at the player's level and in their style
Outside the player's moves, the Twin SHALL play a Stockfish candidate whose loss matches a loss drawn
from the player's measured losses for that game phase, or from a rating model when fewer than 30 are
measured. Captures and checks SHALL be favoured or avoided by the player's capture-and-check rate
against their opponents.

#### Scenario: No evaluations in the sample
- **WHEN** the sample's games carry no per-move evaluations
- **THEN** the losses come from the rating model and the game says so

### Requirement: Game plan by colour and phase
The game plan SHALL be shown for the colour the user will play, grouped into opening, middlegame, endgame, and mind and clock, with one headline per colour that
states the most important advice and the figures it rests on. A group without evidence SHALL say so.

#### Scenario: Switch colour
- **WHEN** the user switches from White to Black
- **THEN** the opening advice and headline use the opponent's games as White
