# otb-games Specification

## Purpose

How over-the-board games are found, stored and told apart from online games.

## Requirements

### Requirement: Games from chess-results.com
The system SHALL find over-the-board games on chess-results.com by player name or FIDE ID and offer them as a source in Scout, Mistake review and the Games page.
Requests SHALL go through the server, for signed-in users, to that site only, with limits on time and size.

#### Scenario: Several players share a name
- **WHEN** a search by name finds games of more than one player
- **THEN** the user picks the player from the list with the number of games of each

#### Scenario: Nothing found
- **WHEN** the site has no games for the name
- **THEN** the user is told that not every tournament uploads its games, and to try a FIDE ID
