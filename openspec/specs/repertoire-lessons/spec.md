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
