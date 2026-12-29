## ADDED Requirements

### Requirement: Signed-in users can send feedback
The system SHALL let a signed-in user send a feedback message with a category (`bug`, `idea` or
`other`) and a text of 10 to 2000 characters from a round button fixed at the bottom-right corner
of every study view, and SHALL store
it in D1 with the user's id, the page path it was sent from, and the time.

#### Scenario: User reports a bug
- **WHEN** a signed-in user opens Feedback, picks Bug, types a message and presses Send
- **THEN** the message is stored and the dialog confirms it was sent

#### Scenario: Empty or oversized message
- **WHEN** the message is shorter than 10 characters after trimming or longer than 2000 characters
- **THEN** the server answers 400 and nothing is stored

#### Scenario: Signed-out visitor
- **WHEN** a request to send feedback carries no session
- **THEN** the server answers 401 and nothing is stored

### Requirement: Feedback sending is rate limited
The system SHALL refuse with 429 a feedback message from a user who already sent 5 messages in
the last 10 minutes.

#### Scenario: Sixth message in ten minutes
- **WHEN** a user who sent 5 messages in the last 10 minutes sends another
- **THEN** the server answers 429 and the message is not stored
