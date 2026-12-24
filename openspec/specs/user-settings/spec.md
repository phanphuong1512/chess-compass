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

### Requirement: First sign-in onboarding
The system SHALL show the welcome screen to a visitor with no repertoire who has not left it, and once to
a signed-in user who has never finished or skipped it, on any device. It SHALL let them play a short line,
enter a Chess.com or Lichess username, open the Library, import a PGN, or skip. Users who signed up before
this requirement SHALL count as onboarded.

#### Scenario: Skip
- **WHEN** a new user skips onboarding
- **THEN** onboarding is not shown again, and Statistics and Mistake review ask for an account when opened

#### Scenario: Scanned as a visitor, then signed in
- **WHEN** a visitor scans an account and then signs in for the first time
- **THEN** the same account is scanned and the result shows without typing the username again

#### Scenario: Visitor imports a PGN
- **WHEN** a signed-out visitor chooses to import a PGN
- **THEN** the sign-in dialog explains that repertoires are saved to an account

### Requirement: Welcome lesson
The welcome screen SHALL offer a playable opening line without sign-in. Each move SHALL come with its reason
and an arrow; a different legal move SHALL be taken back with a short explanation. After the last move the
board SHALL show plan arrows that are playable from that position, and a button to the matching Library course.

#### Scenario: Finish the line
- **WHEN** a visitor plays the five moves
- **THEN** the board shows the plan arrows and a key square, and "Learn this opening" opens the Italian course

### Requirement: Scan result leads with one opening
The scan result SHALL lead with the opening where the player lost the most points, counting only openings
scored below 50%, and SHALL link it to the Library course for the same side when one exists. If no opening is
below 50%, it SHALL say so instead of naming one.

#### Scenario: Even score is not a leak
- **WHEN** a player scored exactly 50% in an opening
- **THEN** that opening is not listed as costing points
