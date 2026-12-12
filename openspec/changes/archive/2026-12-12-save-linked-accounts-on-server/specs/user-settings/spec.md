## MODIFIED Requirements

### Requirement: Linked game accounts
The system SHALL let a user add and remove their Chess.com and Lichess accounts in Connections,
refusing a duplicate, more than 10 accounts, or a username the platform reports as missing. For a
signed-in user the list SHALL be stored on the server, so it is the same after signing out and in
again or on another device, and SHALL be removed from the browser on sign-out. Accounts the user adds
in onboarding, in the Statistics connect card or that load in Mistake review SHALL be added to this list.

#### Scenario: Unknown username
- **WHEN** the user adds a Chess.com username that Chess.com answers 404 for
- **THEN** the account is not added and the form says no such account exists

#### Scenario: Sign out and back in
- **WHEN** a signed-in user with two linked accounts signs out and signs in again
- **THEN** Connections lists the same two accounts without typing them again

#### Scenario: Statistics without an account
- **WHEN** a user with no linked account opens Statistics and adds a Lichess account in the connect card
- **THEN** the account appears in Connections and its games load in Statistics without a reload

## ADDED Requirements

### Requirement: First sign-in onboarding
The system SHALL show onboarding once to a signed-in user who has never finished or skipped it, on any
device, and SHALL let them enter a Chess.com or Lichess username or skip. Users who signed up before
this requirement SHALL count as onboarded.

#### Scenario: Skip
- **WHEN** a new user skips onboarding
- **THEN** onboarding is not shown again, and Statistics and Mistake review ask for an account when opened
