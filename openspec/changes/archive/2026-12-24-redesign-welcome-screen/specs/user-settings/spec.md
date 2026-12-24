## MODIFIED Requirements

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

## ADDED Requirements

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
