# repertoire-lessons Specification

## Purpose

How a repertoire is split into named chapters and lessons, and how the opening name shown for a line follows the moves actually played (move order and transpositions), so learners see the name of the position they reached.

## Requirements

### Requirement: Lines are named by their move order
The system SHALL name a line, chapter or variation after the opening its own move order enters, and
SHALL NOT rename it after a later position that matches a different opening only by transposition.

#### Scenario: Slav stays Slav
- **WHEN** a line begins 1.d4 d5 2.c4 c6 and later reaches a position also known as a Queen's Gambit Declined or English Opening variation
- **THEN** its chapter, title and lesson names keep the Slav or Semi-Slav name

#### Scenario: Generic first moves defer to the position
- **WHEN** a line begins 1.Nf3 d5 2.d4 and only generic names follow from the move order
- **THEN** it takes the name of the more specific opening its position matches

### Requirement: Transpositions are announced
When a lesson line reaches a position that is known as a different opening, the system SHALL show a note naming that opening, without changing the line's own name.

#### Scenario: Slav reaches Orthodox
- **WHEN** a Slav line reaches a Queen's Gambit Declined Orthodox position
- **THEN** the coach feed shows "The position now matches the Queen's Gambit Declined: Orthodox Defense." at that move, and the line keeps its Slav name

### Requirement: Chapters stay few and unambiguous
Chapters with fewer than 5 lines SHALL merge into their parent opening name, or into "Other lines" when they have none, even when only one such chapter is left. When a repertoire holds more than one opening family with a chapter of its own, each chapter title SHALL include its family.

#### Scenario: Mixed course
- **WHEN** a repertoire has Slav and Queen's Gambit Declined chapters
- **THEN** titles read "Slav Defense: Czech Variation" and chapters of one family are listed together

### Requirement: Training a chapter trains only its lines
Training a chapter, variation or branch SHALL include exactly the lines shown in it, identified by their move sequence, even when lines of another chapter end in the same position.

#### Scenario: Accepted does not pull in Ragozin
- **WHEN** the user starts Learn on the Queen's Gambit Accepted chapter
- **THEN** no line of the Ragozin chapter is taught

#### Scenario: Stray transposition in a one-family course
- **WHEN** a Sicilian course has 2 lines that end in a Modern Defense position
- **THEN** those lines are under "Other lines" and every other chapter keeps its short title ("Najdorf Variation")

### Requirement: First-move openings name only their own lines
An opening defined by one first move (English, Van Geet, Hungarian, Mieses, Nimzo-Larsen, Bird, Polish,
Grob; after 1.e4 the Scandinavian, Nimzowitsch, Caro-Kann, French, Sicilian and Alekhine) SHALL name a
line only when the line began with that move. Once a line has played 1...c5, 1...e6, 1...c6, 1...d5 or
1...Nf6 after 1.e4, no other family SHALL rename it.

#### Scenario: Caro-Kann reaches a Scandinavian position
- **WHEN** a line goes 1.e4 c6 2.c4 d5 3.exd5
- **THEN** it keeps the Caro-Kann name

#### Scenario: Knight move after 1.e4
- **WHEN** a line goes 1.e4 e6 2.Nc3 d5
- **THEN** it is named a French Defense, not the Van Geet Opening

### Requirement: Every screen shows the move-order name
The board's opening banner, repertoire arrow labels, the PGN import preview and the name it suggests,
PGN export headers, and the opening family used to pick tactics and master games SHALL use the same
move-order name as chapters and lessons.

#### Scenario: Slav on the board
- **WHEN** the user steps through a Slav line to a position also known as the Orthodox Defense
- **THEN** the board's opening banner shows the Slav or Semi-Slav name

#### Scenario: Importing a Slav PGN
- **WHEN** the user previews a PGN whose main line is a Slav reaching an Orthodox position
- **THEN** the detected opening and the suggested name are Slav, not Queen's Gambit Declined

### Requirement: Variation counts match what opens
A count of variations SHALL equal the number of rows the user sees when opening that chapter or
variation (its direct sub-variations), so a count of variations never exceeds the count of lines in it.

#### Scenario: Nested branches
- **WHEN** a chapter's 3 lines split into 2 variations and one of them splits again into 2
- **THEN** the chapter card shows 3 lines and 2 variations, and that variation's button shows 2 sub-variations

### Requirement: A finished line shows the plans from its last position
When a line is finished in a lesson or review, the board SHALL keep its last position and draw arrows for both
sides' next moves (from the engine) and for structural ideas, and circles on key squares and weak enemy pawns.
A panel SHALL explain each colour and give both sides' plan in words.

#### Scenario: Najdorf line learned as White
- **WHEN** the learner finishes a Najdorf line with ...e5
- **THEN** d5 is circled as a key square, d6 as a weak pawn, and the arrows show the next moves of both sides

#### Scenario: Engine unavailable
- **WHEN** no engine evaluation can be had
- **THEN** only the structural ideas, key squares and weak pawns are drawn, and no move is shown as an engine move

### Requirement: The plan stays until it can be read
The last line SHALL wait for Finish before the summary opens, and auto-next SHALL pause long enough to read the plan.

#### Scenario: Last line of the lesson
- **WHEN** the learner finishes the last line
- **THEN** the plan stays on the board until Finish is pressed, then the summary opens

### Requirement: A lesson fits the phone screen
On a phone the lesson SHALL keep the board in place after every move: the coach chat SHALL scroll inside its own
box to the newest message, never the page, and Hint and Next SHALL stay visible and uncovered under it.

#### Scenario: Long line on a phone
- **WHEN** the learner plays the 8th move of a line on a 390 px wide screen
- **THEN** the board has not moved, the newest coach message is visible, and Next can be tapped without scrolling

### Requirement: The guided pass ends on the plan
In Learn mode the board SHALL stay on the last position with the plans drawn when the guided pass ends. The recall pass SHALL start when the learner asks for it, or by itself after the reading pause when auto-next is on.

#### Scenario: End of the guided pass
- **WHEN** the learner plays the last guided move of a line
- **THEN** the arrows and the plan panel show, and "Play from memory" starts the same line again without arrows

### Requirement: A move badge belongs to its position
The badge of a played move SHALL show only while the position after that move is on the board.

#### Scenario: Line starts again
- **WHEN** a line ends with the learner's move and the board returns to the first position
- **THEN** no badge is on the board

### Requirement: The coach explains each move
A move without an author's note SHALL be explained by what it does on the board, such as a threat, pin, defence, trade or development. After a wrong move the coach SHALL name the reply that wins material or mates, only when there is one, and SHALL say what the right move does.

#### Scenario: Move without a note
- **WHEN** 6...Bg4 is played against a knight on f3 with the queen on d1
- **THEN** the coach says that the knight on f3 is pinned to the queen

#### Scenario: Wrong move that loses a piece
- **WHEN** the learner puts a piece where it can be taken for nothing
- **THEN** the coach names the piece and the capture

### Requirement: Plans grow out of the position reached
Every arrow SHALL start from a piece standing on the final position and SHALL be playable there, or after the earlier arrows of the same side, without waiting for an exchange or a reply. Engine moves SHALL come from the next three moves of each side. When they leave the learner fewer than two moves to draw, the engine's choice with the learner to move SHALL fill in. At least one key square SHALL be circled.

#### Scenario: A move that needs a trade first
- **WHEN** the engine expects ...Nxd4, Qxd4 and then Qc5, and a white knight stands on d4
- **THEN** no arrow goes from d4 to c5

#### Scenario: No outpost for the learner
- **WHEN** no square is an outpost and d6 is a hole that the learner's knight attacks
- **THEN** d6 is circled

### Requirement: A review never shows its answers
While a line is reviewed or practised, the lesson header SHALL name the line by its opening only, and the coach
SHALL NOT list the moves of the line. In a guided lesson the coach MAY list them.

#### Scenario: Reviewing a line
- **WHEN** a user reviews a Budapest Gambit line
- **THEN** the header says "Indian Defense: Budapest Gambit Accepted" with no moves

### Requirement: Repertoires are shown as chapters and sub-variations
The system SHALL group a repertoire's lines into chapters named at the variation level of the
opening name, and SHALL split each chapter at every branch point into nested sub-variations, each
with its moves, its lines, the learned and total count of the repertoire side's moves, and one
action: Review when any of its moves are due, else Learn when any are new, else Practice.

#### Scenario: Najdorf lines
- **WHEN** a Black repertoire holds lines of the Najdorf with 6.Be3 and 6.Bg5
- **THEN** they sit in one Najdorf chapter, with 6.Be3 and 6.Bg5 as sub-variations of it

#### Scenario: Action follows progress
- **WHEN** a sub-variation has a due move
- **THEN** its action is Review, and it trains only the lines of that sub-variation

### Requirement: Learn is a guided lesson
In Learn mode the system SHALL play the opponent's moves automatically, SHALL show an arrow for
each of the user's moves together with the comment or idea stored on that move, and SHALL only
teach lines that contain moves the user has not learned yet.

#### Scenario: Next move shown
- **WHEN** it is the user's turn in a Learn lesson
- **THEN** the board shows an arrow from and to the squares of the expected move

### Requirement: Mistakes are replayed before a line counts as done
When the user plays a wrong move, the system SHALL undo it, SHALL rate that move Again in Learn
and Review, and SHALL ask for every missed move again at the end of the line; the line is complete
only after each missed move has been played correctly.

#### Scenario: One mistake in a line
- **WHEN** the user plays a wrong move once and then finishes the line
- **THEN** the position of that move is shown again and the line completes after the correct move is played

### Requirement: Lesson grading respects the schedule
The system SHALL rate a correct first try Good only for moves the session should schedule (new
moves in Learn, due or new moves in Review), SHALL rate a correct move after a hint Hard in Review,
SHALL grade each move at most once per session, and SHALL NOT change any card in Practice.

#### Scenario: Practice leaves cards alone
- **WHEN** the user plays a line in Practice, with or without mistakes
- **THEN** no card's schedule changes

### Requirement: Learn reviews each line from memory
In Learn mode, after the user plays a line guided by arrows, the system SHALL show the line's plan and then replay the same line from its first move without arrows before moving to the next line. Only this recall pass SHALL grade moves, with the Review rules: correct first try Good, correct after a hint Hard, wrong Again. Moves missed in the recall pass SHALL be replayed before the line counts as done.

#### Scenario: Line learned
- **WHEN** the user finishes a line with the arrows in a Learn lesson
- **THEN** the same line starts again without arrows, and the next line starts only after it is played

#### Scenario: Guided pass is not graded
- **WHEN** the user plays a new move by following the arrow
- **THEN** its card is not scheduled until the user plays it from memory in the recall pass

### Requirement: The first lesson is offered
On the board of a repertoire with at least three positions to learn, a signed-in user who has never learned a position in any repertoire SHALL be offered the first lesson by a notice with one button. Closing the notice SHALL keep it away on that device.

#### Scenario: Course just added
- **WHEN** a new user adds a course from the Library and its board opens
- **THEN** a notice offers "Learn the first line", and the button starts the lesson

#### Scenario: Already learning
- **WHEN** the user has learned at least one position
- **THEN** no notice is shown
