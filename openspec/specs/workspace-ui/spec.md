# workspace-ui Specification

## Purpose
How the pages of the workspace are titled, reached and ordered, so a user always knows where they are and what to do next.

## Requirements

### Requirement: One title per page
Every workspace page SHALL have one heading, worded the same in the page and in the phone's top bar. On phones
the title SHALL show once, in the top bar.

#### Scenario: Open a page on a phone
- **WHEN** a user opens Statistics on a phone
- **THEN** the top bar says "Statistics" and the page does not repeat it

### Requirement: Phone menu in thumb reach
The phone bottom bar SHALL hold Dashboard, Openings, Mistakes, Games and Menu. Menu SHALL open every other
section and SHALL be marked as current while one of them is open.

#### Scenario: On a page outside the bar
- **WHEN** a user is on Puzzles on a phone
- **THEN** Menu is marked, and pressing it lists all sections

### Requirement: Lesson lists name the next step
The middlegame and endgame lists SHALL offer one main button that opens the next unfinished lesson by name; for
middlegame, a topic already begun comes first. The endgame list SHALL open on the chapter of the next unsolved
position until the user picks a chapter, and SHALL keep the picked chapter while they stay on the page.

#### Scenario: First visit to Endgames
- **WHEN** a user with no solved position opens Endgames
- **THEN** only the first chapter is listed and the button names its first position

### Requirement: Mistake review shows a running search
While the first analysis runs and no mistake is known yet, Mistake review SHALL show its progress and SHALL NOT
ask the user to start an analysis.

#### Scenario: Analysis in progress
- **WHEN** games were loaded and the engine is still checking them
- **THEN** a progress bar shows, with a note that positions appear there

### Requirement: Finished things step aside
The getting-started card SHALL list only the steps still to do, with the count of finished ones. Achievements
SHALL list the earned ones first, then the locked ones closest to being earned.

#### Scenario: Four of six steps done
- **WHEN** a user has finished four steps
- **THEN** the card shows 4/6 and the two that remain
