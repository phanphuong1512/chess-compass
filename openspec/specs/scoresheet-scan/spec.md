# scoresheet-scan Specification

## Purpose

How a photo or typed copy of a paper scoresheet becomes a legal, saved game.

## Requirements

### Requirement: Scoresheet to game
The system SHALL turn a photo of a handwritten scoresheet, or typed or pasted moves, into a legal game. It SHALL accept Vietnamese
(V, H, X, T, M) and international (K, Q, R, B, N) piece letters, skip struck-out rows, and choose the legal game that best explains the whole sheet.

#### Scenario: Vietnamese letters
- **WHEN** the sheet reads `1. e4 e5 2. Mf3 Mc6 3. Tb5`
- **THEN** the game is 1. e4 e5 2. Nf3 Nc6 3. Bb5

#### Scenario: Miswritten move
- **WHEN** Black's third move reads `Nf3`, which is illegal, and `Nf6` fits the following moves
- **THEN** the move becomes Nf6 and the cell is marked as corrected, with the original text shown

#### Scenario: Struck-out row
- **WHEN** a row is crossed out and the game continues on the next row
- **THEN** the crossed-out row adds no moves

### Requirement: Doubtful cells are shown, not hidden
Each move SHALL be marked as read, corrected, or to be checked. The user SHALL be able to replace any move with a likely or any other legal move;
the following moves SHALL then be resolved again and earlier user choices kept.

#### Scenario: User picks another move
- **WHEN** the user picks another move for a cell
- **THEN** that move is fixed and the later cells are resolved from the new position

### Requirement: Scan access and privacy
Reading a photo SHALL need a signed-in user; typed moves SHALL work for everyone. The photo SHALL NOT be stored, and the dialog SHALL say so.
When the reader is unavailable the dialog SHALL say so and offer typing.

#### Scenario: Reader unavailable
- **WHEN** the photo service fails
- **THEN** no scan is counted and the user can type the moves in the same dialog

### Requirement: Save and review
The user SHALL be able to enter players, result, date, event and their own colour, save the game to Games and open its review at once.

#### Scenario: Save
- **WHEN** the user saves a scanned game
- **THEN** it is listed in Games and its review opens from the user's side
