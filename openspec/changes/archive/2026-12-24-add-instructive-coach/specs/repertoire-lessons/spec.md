## ADDED Requirements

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
