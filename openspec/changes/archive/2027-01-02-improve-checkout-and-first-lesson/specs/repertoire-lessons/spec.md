## ADDED Requirements
### Requirement: The first lesson is offered
On the board of a repertoire with at least three positions to learn, a signed-in user who has never learned a position in any repertoire SHALL be offered the first lesson by a notice with one button. Closing the notice SHALL keep it away on that device.

#### Scenario: Course just added
- **WHEN** a new user adds a course from the Library and its board opens
- **THEN** a notice offers "Learn the first line", and the button starts the lesson

#### Scenario: Already learning
- **WHEN** the user has learned at least one position
- **THEN** no notice is shown
