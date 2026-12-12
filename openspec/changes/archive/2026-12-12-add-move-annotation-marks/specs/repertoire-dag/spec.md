## ADDED Requirements

### Requirement: Move annotation marks
A move SHALL carry an optional quality mark (book, brilliant, great shown as Perfect, best, excellent, good, forced, inaccuracy, mistake, miss, blunder), saved inside the move's annotation. The Comments tab SHALL offer the marks from a "+" menu next to the move chip, and picking the move's current mark SHALL clear it. The move list SHALL show the mark icon and the comment text after the move.

#### Scenario: Mark a move
- **WHEN** the user opens the "+" menu on 2…Nc6 and picks Book
- **THEN** the move keeps the mark after reload and the move list shows the Book icon after Nc6

#### Scenario: Clear a mark
- **WHEN** the user picks Book again on a move already marked Book
- **THEN** the mark is removed
