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
all its chapters. The free plan's repertoire line cap SHALL still apply when the moves are saved.

#### Scenario: Free account adds the Caro-Kann
- **WHEN** an account with free-plan limits adds a course whose fourth chapter is the Exchange Variation
- **THEN** its repertoire gets every chapter, the Exchange Variation included
