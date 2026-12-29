## ADDED Requirements

### Requirement: Admin dashboard shows user feedback
The system SHALL list every feedback message on `/admin`, newest first, with the sender's name and
email, category, page, time and whether it is resolved; SHALL let the owner filter by
Open / Resolved / All and by category; and SHALL let only the owner mark a message resolved or
reopen it. Any other caller of the admin feedback endpoint SHALL get a not-found response.

#### Scenario: Owner reads new feedback
- **WHEN** a user sends feedback and the owner reloads `/admin`
- **THEN** the message appears at the top of the Feedback section under Open

#### Scenario: Owner resolves a message
- **WHEN** the owner presses Resolve on a message
- **THEN** it moves to Resolved and stays there after a reload

#### Scenario: Non-admin calls the admin endpoint
- **WHEN** a signed-in user who is not the owner sends a request to the admin feedback endpoint
- **THEN** the server answers 404 and nothing changes
