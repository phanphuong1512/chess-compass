## ADDED Requirements

### Requirement: Entered accounts are checked before they are trusted
When the user commits a username (Enter, leaving the field, or switching platform), the system SHALL ask the platform whether the account exists, show a spinner while asking, a tick when it exists and a not-found message when it does not, and SHALL leave accounts known not to exist out of the download. A failed check (offline, rate limit) SHALL NOT block the account.

#### Scenario: Name typed but not committed
- **WHEN** the user is still typing a username
- **THEN** no spinner and no tick is shown

#### Scenario: Account exists
- **WHEN** the user presses Enter after typing an existing Chess.com username
- **THEN** a spinner shows on the Chess.com tile and the field, then a tick replaces it

#### Scenario: Account does not exist
- **WHEN** the platform answers that the account does not exist
- **THEN** the tile and field show an alert, a message names the account, and the account is not downloaded
