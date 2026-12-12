## MODIFIED Requirements

### Requirement: Settings page
The system SHALL provide `/settings` to signed-in users with Account, Appearance and Connections
tabs. Account SHALL show the email read-only, an avatar picker (Google picture or one of eight animals),
and a public name field that shows the Google name until the user types another one (2-30 characters,
unique), with a way back to the Google name. Appearance SHALL open with the colour theme and the
language side by side. Signed-out visitors SHALL see a sign-in prompt instead.

#### Scenario: User renames themself
- **WHEN** a signed-in user enters a valid, unused public name and presses Save
- **THEN** the name is saved and shown on the leaderboard and the account card

#### Scenario: User picks an animal avatar
- **WHEN** a signed-in user picks the rabbit in the avatar picker
- **THEN** the rabbit replaces their Google picture on the leaderboard and the account card

#### Scenario: User changes language in Appearance
- **WHEN** a signed-in user picks English in the Language card
- **THEN** the interface switches to English at once
