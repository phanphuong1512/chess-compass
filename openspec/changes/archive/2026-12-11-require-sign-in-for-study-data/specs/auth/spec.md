## ADDED Requirements

### Requirement: Study data needs sign-in
The system SHALL show a Google sign-in card instead of My Repertoire, Statistics and Achievements to a signed-out visitor, and SHALL start Google sign-in instead of writing anything when a signed-out visitor creates a repertoire, adds a library course, adds a line or adds a deviation to training. Nothing SHALL ever require payment.

#### Scenario: Signed-out visitor opens My Repertoire
- **WHEN** a visitor without a session opens `/repertoire`
- **THEN** a card explains that repertoires are saved to the account and offers Sign in with Google

#### Scenario: Signed-out visitor adds a library course
- **WHEN** a visitor without a session adds a course from the Library
- **THEN** Google sign-in starts and no repertoire is created
