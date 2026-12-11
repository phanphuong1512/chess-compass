## ADDED Requirements

### Requirement: Finishing a Library import does not move a user who left
When adding a Library course finishes, the system SHALL open the new repertoire only if the user is still on the Library. Otherwise it SHALL show a notice with an action to open the repertoire and SHALL NOT change the page. A failed import SHALL show an error notice.

#### Scenario: User waits on the Library
- **WHEN** the user adds a course and stays on the Library until it is saved
- **THEN** the repertoire opens

#### Scenario: User moves on while it saves
- **WHEN** the user adds a course and opens Games before it is saved
- **THEN** Games stays on screen and a notice offers to open the repertoire

#### Scenario: Import fails
- **WHEN** saving the course fails
- **THEN** an error notice names the course
