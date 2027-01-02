# user-feedback Specification

## Purpose

How signed-in users send feedback, when the app asks for it, and the Premium gift for the first one.

## Requirements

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

### Requirement: Feedback prompt after a finished session
The system SHALL, after a signed-in user finishes a lesson session, show a small non-blocking card
asking for feedback that opens the feedback dialog. It SHALL NOT show before the second finished
session, more than once in 7 days, after three dismissals, or within 60 days of sent feedback.

#### Scenario: Second finished session
- **WHEN** a user finishes their second lesson session
- **THEN** the feedback card appears, and its button opens the feedback dialog

#### Scenario: Asked this week
- **WHEN** the card was shown 2 days ago and the user finishes another session
- **THEN** the card does not appear

### Requirement: Gift for the first feedback
The system SHALL add 30 days of Premium when an account sends its first feedback since this gift exists, once per account
even if the account is deleted and made again. The feedback dialog SHALL announce the gift only while it can still be earned.
Lifetime Premium earns nothing. A gift that fails SHALL NOT lose the message.

#### Scenario: First message
- **WHEN** a free user sends their first feedback
- **THEN** the message is stored, Premium is on for 30 days and the dialog says so

#### Scenario: Second message
- **WHEN** the same user sends another
- **THEN** the message is stored and no days are added

### Requirement: A message from the owner to one account
The system SHALL show an unseen owner message in a dialog to the signed-in account it is addressed to, and to nobody else,
until that account closes it once. The dialog SHALL offer to send feedback. A message that cannot be read SHALL NOT affect sign-in.

#### Scenario: Message waiting
- **WHEN** an account with an unseen message opens the workspace
- **THEN** the dialog shows the message, and after it is closed it does not appear again on any device

#### Scenario: Another account
- **WHEN** a different account opens the workspace or tries to mark that message as seen
- **THEN** it sees no message and the message stays unseen for its owner
