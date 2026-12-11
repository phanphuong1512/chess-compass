## REMOVED Requirements

### Requirement: Chapters panel groups lines under static headings and nested branches
**Reason**: The owner asked to drop the section headings.
**Migration**: Replaced by "Chapters panel rows can be arranged, renamed, removed and trained".

## ADDED Requirements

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
