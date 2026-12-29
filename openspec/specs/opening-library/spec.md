# opening-library Specification

## Purpose

The built-in opening library: how courses are listed, what a course page shows and what adding a course copies into the user's repertoires.

## Requirements

### Requirement: Library rows by side and first move
The Library SHALL list courses in rows: the most played courses first, then White courses opening
1.e4, other White courses, Black courses against 1.e4 and other Black courses. A search SHALL show the
matching courses as one grid.

#### Scenario: Black course against 1.e4
- **WHEN** the Library lists the Caro-Kann (Black, 1.e4 c6)
- **THEN** it appears in "Black · against 1.e4" and not in a White row

### Requirement: Course page
Opening a course SHALL show its page at `/library?course=<id>` with the course's side, description,
chapter, variation and master-game counts, an Add button and the tabs About, Chapters and Feedback.
Feedback SHALL be sent through the feedback endpoint with the course page as its page.

#### Scenario: Back to the list
- **WHEN** the user opens a course and presses the browser's back button
- **THEN** the Library list is shown again

### Requirement: Every course chapter is open
Every chapter of every library course SHALL be available on every plan, and adding a course SHALL copy
all its chapters and lines, whatever the plan. The free plan SHALL NOT cap what is saved; its cap is
on learning (premium-billing, "Free-plan learning cap").

#### Scenario: Free account adds the Caro-Kann
- **WHEN** an account with free-plan limits adds a course whose fourth chapter is the Exchange Variation
- **THEN** its repertoire gets every chapter and every line, the Exchange Variation included

#### Scenario: Free account at the cap adds a course
- **WHEN** an account that has already learned 200 lines adds a course
- **THEN** every chapter of the course is saved and listed, and its lines can be browsed

### Requirement: Library courses are built from master games
The system SHALL ship library courses generated from the Lichess Masters database by the course
build script. On the opponent's turn a course SHALL include every reply whose probability of
being reached in master games is at or above the course threshold; on the repertoire side it SHALL
play the course spec's choice, else the most-played master move unless the engine shows it more
than 0.35 pawns worse than an alternative.

#### Scenario: Popular reply is covered
- **WHEN** a reply is played in master games often enough to clear the course threshold
- **THEN** the course contains that reply and a repertoire answer to it

#### Scenario: One answer per position
- **WHEN** a position is reached on the repertoire side and the spec declares no system choice there
- **THEN** the course plays a single move there, also when it is reached by transposition

### Requirement: One repertoire move per position
A course SHALL play exactly one move of the repertoire side in each position, except in positions
the course spec declares as a system choice, where each listed move is taught in its own chapter.

#### Scenario: Declared system choice
- **WHEN** the Sicilian spec lists 5...a6 and 5...g6 as systems after 5.Nc3
- **THEN** the course teaches both moves there and one move everywhere else

### Requirement: One course per opening system
The library SHALL NOT split one opening into several courses. Variations of an opening (Najdorf
and Dragon in the Sicilian, open and closed Sicilians) SHALL be chapters of the same course,
named at the variation level, with deeper named lines as sub-variations of those chapters.

#### Scenario: Sicilian systems
- **WHEN** the user opens the Sicilian course
- **THEN** it has a Najdorf chapter and a Dragon chapter, and anti-Sicilians such as the Alapin are chapters of the same course

### Requirement: Courses explain their ideas
Each course SHALL carry hand-written comments at its key positions explaining plans and
structures, and the build SHALL fail when a comment refers to a move path that is not in the course.

#### Scenario: Comment on a missing line
- **WHEN** a course spec comments a path the generated tree does not contain
- **THEN** the build stops and names the path

### Requirement: Library cards show real figures
The Library SHALL show, for each course, the number of lines, the positions to learn, the
deepest move, the share of master games the course covers and its chapter names, all computed
by the build; it SHALL NOT show ratings or authors that are not real.

#### Scenario: Card figures
- **WHEN** the user opens the Library
- **THEN** every card's line count equals the number of lines in the course's PGN

#### Scenario: Copy of a course
- **WHEN** the user adds a course to their repertoires
- **THEN** the repertoire contains every move of the course; its line count can be higher than the card's, because a position reached by transposition is counted once per path in a repertoire
