## MODIFIED Requirements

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

## ADDED Requirements

### Requirement: Merge same-family repertoires
When the user merges same-family repertoires, the system SHALL save the merged moves on the server before
it deletes any source repertoire. When saving or deleting fails, the sources not yet deleted SHALL stay and
the user SHALL be told, and merging again SHALL finish the job.

#### Scenario: Server refuses the moves
- **WHEN** the server fails to save the merged moves
- **THEN** no repertoire is deleted and an error notice says no moves were lost
