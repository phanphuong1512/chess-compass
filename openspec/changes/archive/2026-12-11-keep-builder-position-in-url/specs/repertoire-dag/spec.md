## ADDED Requirements

### Requirement: The builder's position survives a reload
The repertoire builder SHALL keep the open repertoire, the current line (as UCI moves) and the shown move in the `/repertoire` URL, and SHALL reopen that position when the page loads with those parameters. Updating the URL SHALL NOT add browser history entries. Invalid parameters SHALL be ignored from the first invalid part on, without an error.

#### Scenario: Reload deep in a line
- **WHEN** a user is on move 7 of a line in a repertoire and reloads the page
- **THEN** the same repertoire opens on the board at move 7 of that line, with the rest of the line still available

#### Scenario: Unknown repertoire in the URL
- **WHEN** the URL names a repertoire the user does not have
- **THEN** the repertoire dashboard is shown and the parameters are dropped from the URL

#### Scenario: Illegal move in the URL
- **WHEN** the line in the URL contains an illegal or malformed move
- **THEN** only the moves before it are restored
