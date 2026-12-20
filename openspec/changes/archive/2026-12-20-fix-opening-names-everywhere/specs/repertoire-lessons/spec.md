## MODIFIED Requirements

### Requirement: Lines are named by their move order
The system SHALL name a line, chapter or variation after the opening its own move order enters, and
SHALL NOT rename it after a later position that matches a different opening only by transposition.

#### Scenario: Slav stays Slav
- **WHEN** a line begins 1.d4 d5 2.c4 c6 and later reaches a position also known as a Queen's Gambit Declined or English Opening variation
- **THEN** its chapter, title and lesson names keep the Slav or Semi-Slav name

#### Scenario: Generic first moves defer to the position
- **WHEN** a line begins 1.Nf3 d5 2.d4 and only generic names follow from the move order
- **THEN** it takes the name of the more specific opening its position matches

## ADDED Requirements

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
