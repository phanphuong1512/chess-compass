## ADDED Requirements

### Requirement: A message from the owner to one account
The system SHALL show an unseen owner message in a dialog to the signed-in account it is addressed to, and to nobody else,
until that account closes it once. The dialog SHALL offer to send feedback. A message that cannot be read SHALL NOT affect sign-in.

#### Scenario: Message waiting
- **WHEN** an account with an unseen message opens the workspace
- **THEN** the dialog shows the message, and after it is closed it does not appear again on any device

#### Scenario: Another account
- **WHEN** a different account opens the workspace or tries to mark that message as seen
- **THEN** it sees no message and the message stays unseen for its owner
