## ADDED Requirements

### Requirement: Clicks land on the square under the pointer
The board SHALL map every press to the square under the pointer, even after the board moved on the page without a scroll or resize (for example inside a dialog whose height changed).

#### Scenario: Board moved by a growing dialog
- **WHEN** the play view grows after a few moves and the user then clicks a4
- **THEN** a4 is selected, not a5
