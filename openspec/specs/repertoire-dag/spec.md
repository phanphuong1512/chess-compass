# repertoire-dag Specification

## Purpose
Store opening repertoires as a transposition-aware directed acyclic graph of positions, so that different move orders reaching the same position share one node. Implemented in `lib/chess/dag.ts`.

## Requirements

### Requirement: Positions are keyed by normalized FEN
The system SHALL identify each repertoire node by its FEN with the half-move clock and full-move number removed (piece placement, side to move, castling rights and en-passant square only).

#### Scenario: Same position reached at different move numbers
- **WHEN** two FENs differ only in their half-move clock or full-move number
- **THEN** both map to the same node id

### Requirement: Transpositions converge to one node
The system SHALL reuse the existing node when an added move leads to a position already in the graph, and SHALL report that the move was a transposition.

#### Scenario: Two move orders, one position
- **WHEN** a user adds 1.d4 Nf6 2.c4 and then 1.c4 Nf6 2.d4 to the same repertoire
- **THEN** both lines end at the same node and the second addition is reported as a transposition

### Requirement: Edges are scoped to a repertoire
The system SHALL store each move as an edge carrying its repertoire id, SAN, UCI and sort order, and SHALL NOT create a duplicate edge for the same from-node, to-node, SAN and repertoire.

#### Scenario: Re-adding an existing move
- **WHEN** a move that already exists in the repertoire is added again with an annotation
- **THEN** no new edge is created and the annotation is merged into the existing edge

#### Scenario: Same move in two repertoires
- **WHEN** the same move from the same position is added to two different repertoires
- **THEN** each repertoire has its own edge and they share the from- and to-nodes

### Requirement: Illegal moves are rejected
The system SHALL reject a move that is not legal in the from-position, both in the in-browser graph and in `POST /api/study/moves`, where the resulting position must also match the submitted `toFen`.

#### Scenario: Illegal SAN
- **WHEN** a caller adds a SAN that is illegal from the given FEN
- **THEN** an error is thrown and the graph is unchanged

#### Scenario: Illegal move sent to the API
- **WHEN** `POST /api/study/moves` receives a SAN that is illegal from `fromFen`, or a `toFen` that the move does not produce
- **THEN** the response status is 400 and nothing is stored

### Requirement: Main line is the first-ordered edge
The system SHALL treat the edge with the lowest sort order from each node as the main line, and SHALL allow a variation to be promoted to main line.

#### Scenario: Promote a variation
- **WHEN** a user promotes a non-main move at a position
- **THEN** that move becomes the first-ordered edge for that repertoire at that position

### Requirement: Repertoire exports to PGN
The system SHALL export a repertoire to PGN including variations and move annotations (NAG symbols and comments).

#### Scenario: Export with a variation
- **WHEN** a repertoire with a main line and one side variation is exported
- **THEN** the PGN contains the main line with the variation in parentheses

### Requirement: Duplicate stored moves are ignored
The system SHALL treat a move stored more than once for the same repertoire and position as one move, and SHALL seed the default repertoires at most once even when startup runs twice. This SHALL hold for every view built from the stored moves, including the repertoire graph, not only for the repertoire DAG.

#### Scenario: Doubled edges
- **WHEN** the same edge is loaded twice into the repertoire DAG
- **THEN** the repertoire has the same lines as with a single copy

#### Scenario: Doubled move in the graph
- **WHEN** a move such as `4. g3` is stored twice for the same position and repertoire
- **THEN** the graph shows one `4. g3` box with one copy of each continuation

### Requirement: The builder's position survives a reload
The repertoire builder SHALL keep the open repertoire, the current line (as UCI moves) and the shown move in the `/repertoire` URL, and SHALL reopen that position when the page loads with those parameters. Updating the URL SHALL NOT add browser history entries. Invalid parameters SHALL be ignored from the first invalid part on, without an error.

#### Scenario: Reload deep in a line
- **WHEN** a user is on move 7 of a line in a repertoire and reloads the page
- **THEN** the same repertoire opens on the board at move 7 of that line, with the rest of the line still available

#### Scenario: Unknown repertoire in the URL
- **WHEN** the URL names a repertoire the user does not have
- **THEN** the repertoire dashboard is shown and the parameters are dropped from the URL

#### Scenario: Illegal move in the URL
- **WHEN** the line in the URL contains an illegal or malformed move
- **THEN** only the moves before it are restored

### Requirement: Finishing a Library import does not move a user who left
When adding a Library course finishes, the system SHALL open the new repertoire only if the user is still on the Library. Otherwise it SHALL show a notice with an action to open the repertoire and SHALL NOT change the page. A failed import SHALL show an error notice.

#### Scenario: User waits on the Library
- **WHEN** the user adds a course and stays on the Library until it is saved
- **THEN** the repertoire opens

#### Scenario: User moves on while it saves
- **WHEN** the user adds a course and opens Games before it is saved
- **THEN** Games stays on screen and a notice offers to open the repertoire

#### Scenario: Import fails
- **WHEN** saving the course fails
- **THEN** an error notice names the course

### Requirement: Chapters panel rows can be arranged, renamed, removed and trained
The chapters panel SHALL show the repertoire's top-level branches as collapsible rows without section headings, each opening onto its own branches. Each row SHALL show a drag grip on hover to reorder it among its siblings, and a menu with a "Play as" white/black king switch, Learn mode (that branch only, from the chosen side), Rename, and Remove (the branch's first move and everything after it, after a confirm). Names, order and sides SHALL be kept per repertoire on the device.

#### Scenario: Train a branch as the other side
- **WHEN** the user switches "Play as" to the black king on a branch of a White repertoire and picks Learn mode
- **THEN** the lesson covers only that branch and the user plays Black's moves

### Requirement: Chapter folders in the chapters panel
"+ Chapter" SHALL add a renamable folder that top-level branches can be dragged into and out of. Removing a folder SHALL keep its lines. Folders SHALL be kept per repertoire on the device.

#### Scenario: Drag a branch into a chapter folder
- **WHEN** the user clicks "+ Chapter", names the folder, and drags "3...Nf6 Two Knights Defense" onto it
- **THEN** the branch is listed inside the folder, and stays there after a reload

### Requirement: Add position dialog
"+ Position" SHALL open a dialog with a FEN field, a board editor (move, remove, and place white or black pieces), side to move, castling rights the pieces allow, and en passant squares a pawn could have just made possible. "Add position" SHALL be disabled while the position is illegal (not exactly one king per side, pawns on the first or last rank, or a FEN chess.js rejects), and on adding the position SHALL be listed in the panel and shown on the board.

#### Scenario: Illegal position
- **WHEN** the user removes the white king in the editor
- **THEN** the dialog says each side needs exactly one king and "Add position" is disabled

### Requirement: Graph move hover card and context menu
Hovering a move in the board's line graph SHALL show the move, its estimated probability of being reached (from game frequencies, "—" when unknown) and the Stockfish cloud evaluation after it with a move-quality icon. Right-clicking a move SHALL open a menu with Copy position, which copies the full FEN after the move, and Delete moves, which removes the move and everything after it after a confirm click.

#### Scenario: Copy a position
- **WHEN** the user right-clicks "4. Nc3" and picks Copy position
- **THEN** the clipboard holds the full FEN after that move, e.g. "r1bqk1nr/pppp1ppp/2n5/2b1p3/4P3/2N2N2/PPPP1PPP/R1BQKB1R w KQkq - 4 4"

#### Scenario: Hover shows the numbers
- **WHEN** the user rests the mouse on "2... Nc6"
- **THEN** a card shows its estimated probability and the evaluation, e.g. "+0.22" with a Best icon

### Requirement: Move annotation marks
A move SHALL carry an optional quality mark (book, brilliant, great shown as Perfect, best, excellent, good, forced, inaccuracy, mistake, miss, blunder), saved inside the move's annotation. The Comments tab SHALL offer the marks from a "+" menu next to the move chip, and picking the move's current mark SHALL clear it. The move list SHALL show the mark icon and the comment text after the move.

#### Scenario: Mark a move
- **WHEN** the user opens the "+" menu on 2…Nc6 and picks Book
- **THEN** the move keeps the mark after reload and the move list shows the Book icon after Nc6

#### Scenario: Clear a mark
- **WHEN** the user picks Book again on a move already marked Book
- **THEN** the mark is removed

### Requirement: Import from a Lichess study
The PGN import SHALL accept a Lichess study as a study or chapter URL, a `.pgn` or `/api/study` export URL,
or a bare 8-character id, and SHALL fetch its PGN on the server. It SHALL answer a clear message when the
study is private or missing, when Lichess rate-limits the request, and when the study has no moves.

#### Scenario: Chapter URL
- **WHEN** the user pastes https://lichess.org/study/AbCdEfGh/IjKlMnOp
- **THEN** only that chapter's PGN is imported

#### Scenario: Rate-limited
- **WHEN** Lichess answers 429
- **THEN** the import says Lichess is rate-limiting requests and to try again in a moment

### Requirement: Delete a repertoire
The user SHALL be able to delete a repertoire from its page or its card, after confirming. The system
SHALL delete it on the server first, with its moves, cards, review logs and deviations, and only then
on the device. When the server delete fails the repertoire SHALL stay and the user SHALL be told.

#### Scenario: Server refuses
- **WHEN** the delete request fails on the server
- **THEN** the repertoire is still listed and the user sees "Could not delete repertoire."

### Requirement: Move feedback during line training
During a Learn or Review session the system SHALL mark the user's move on its destination square with a
game-review style badge: Correct for the line's move, Alternative for another known move from that
position (the user's repertoires of the trained colour, or the course book), Wrong otherwise. A move known
only from a repertoire of the other colour SHALL be Wrong. Alternative and Wrong moves SHALL be
taken back; an Alternative on the first try SHALL rate the card Hard, not Again.

#### Scenario: Right move
- **WHEN** the line expects Nf3 and the user plays Nf3
- **THEN** Nf3 stays on the board with a green check badge on f3

#### Scenario: Move from another line
- **WHEN** the line expects Nf3, the user plays c4, and c4 is in the user's repertoire from this position
- **THEN** c4 shows the Alternative badge, is taken back, and the coach says it belongs to another line

#### Scenario: Wrong move
- **WHEN** the user plays a move that is neither the line's move nor a known alternative
- **THEN** the move shows the Wrong badge and is taken back, and the card is rated Again

#### Scenario: Move of the other colour's repertoire
- **WHEN** the user trains White and plays a White move that only their Black repertoire holds, as an opponent move
- **THEN** the move shows the Wrong badge and the card is rated Again

### Requirement: Merge same-family repertoires
When the user merges same-family repertoires, the system SHALL save the merged moves on the server before
it deletes any source repertoire. When saving or deleting fails, the sources not yet deleted SHALL stay and
the user SHALL be told, and merging again SHALL finish the job.

#### Scenario: Server refuses the moves
- **WHEN** the server fails to save the merged moves
- **THEN** no repertoire is deleted and an error notice says no moves were lost

### Requirement: Repertoire page offers master games of its opening
The repertoire overview SHALL show a Master Games card after the chapters, listing up to 20 Lichess Masters games that reach the repertoire's trunk or chapter positions, without duplicates. Each game SHALL be readable move by move, with the move where it leaves the repertoire marked, and SHALL count as read once replayed to its last move.

#### Scenario: Reading a master game
- **WHEN** the user opens Master Games on a Caro-Kann repertoire and steps a game to its final move
- **THEN** the game is marked read and the card's count rises by one, up to the number of games listed

### Requirement: Repertoire page offers tactics from its opening
The repertoire overview SHALL show a Tactics card when the repertoire's opening family is known, serving Lichess puzzles from games of that family. A puzzle SHALL count toward the goal of 20 only once, and only when solved without a wrong move or the shown solution.

#### Scenario: Solving an opening puzzle
- **WHEN** the user trains Tactics on a Vienna repertoire and solves a puzzle cleanly
- **THEN** the puzzle came from the Vienna Game family and the card shows one more solved puzzle

### Requirement: Play against the bot from a repertoire
The repertoire page SHALL offer a game against a bot that answers with the opponent moves stored in
the repertoire while the game stays in it, then plays at a chosen rating. A user move that differs from
the repertoire's prepared move SHALL be flagged with the prepared move.

#### Scenario: Leaving the repertoire
- **WHEN** the repertoire prepares 4.dxe4 and the user plays 4.Nf6
- **THEN** the move is marked and the prepared move is shown
