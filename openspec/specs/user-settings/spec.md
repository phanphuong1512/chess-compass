# user-settings Specification

## Purpose

What a signed-in user can change about their own account and device: public name, language, board look, linked game accounts, and deleting the account.

## Requirements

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

### Requirement: Board look preferences
The system SHALL let a user pick a board colour theme and turn board coordinates on or off. The
choice SHALL be stored on the device only, apply to every board at once, and apply before the
first paint on later visits.

#### Scenario: User picks a board theme
- **WHEN** the user picks Green in Appearance
- **THEN** every board uses the Green squares, also after a reload

### Requirement: Linked game accounts
The system SHALL let a user add and remove their Chess.com and Lichess accounts in Connections,
refusing a duplicate, more than 10 accounts, or a username the platform reports as missing.

#### Scenario: Unknown username
- **WHEN** the user adds a Chess.com username that Chess.com answers 404 for
- **THEN** the account is not added and the form says no such account exists

### Requirement: Account deletion
The system SHALL delete a user's account only after the user types their account email, and
SHALL then remove every row the user owns (repertoires, edges, cards, review logs, deviations,
feedback) and their user record, and end the session. Other users' data SHALL be untouched.

#### Scenario: Wrong confirmation
- **WHEN** a delete request carries an email that is not the account's
- **THEN** the server answers 400 and nothing is deleted

#### Scenario: Confirmed deletion
- **WHEN** a signed-in user types their email and confirms
- **THEN** all their rows are deleted, the session cookie is cleared and the app returns to the start page
