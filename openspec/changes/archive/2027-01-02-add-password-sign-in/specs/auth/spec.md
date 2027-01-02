## RENAMED Requirements
- FROM: `### Requirement: Google OAuth sign-in`
- TO: `### Requirement: Sign-in with Google`

## MODIFIED Requirements
### Requirement: Sign-in with Google
The system SHALL offer Google OAuth sign-in, using `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET` from the environment or Cloudflare secrets.

#### Scenario: Successful callback
- **WHEN** Google redirects back to `/api/auth/callback/google` with a valid code
- **THEN** a session cookie is set and the user is redirected into the app

### Requirement: Study data needs sign-in
The system SHALL show a sign-in card instead of My Repertoire, Statistics and Achievements to a signed-out visitor, and SHALL ask to sign in instead of writing anything when a signed-out visitor creates a repertoire, adds a library course, adds a line or adds a deviation to training. Nothing SHALL ever require payment.

#### Scenario: Signed-out visitor opens My Repertoire
- **WHEN** a visitor without a session opens `/repertoire`
- **THEN** a card explains that repertoires are saved to the account and offers Google, and email and password

#### Scenario: Signed-out visitor adds a library course
- **WHEN** a visitor without a session adds a course from the Library
- **THEN** a dialog asks them to sign in and no repertoire is created

## ADDED Requirements
### Requirement: Sign-in with email and password
`/login` SHALL let a visitor sign in, or create an account with a display name, an email and a password of at least 8 characters, and SHALL then open the page they came from (same site only). The password SHALL be stretched in the browser (PBKDF2-SHA-256, 600,000 rounds) and SHALL NOT be sent or stored; the server SHALL store only a salted hash of the result. An email that already has an account, by Google or by password, SHALL NOT be registered.

#### Scenario: New account
- **WHEN** a visitor registers with a new email from `/login?returnTo=/pricing`
- **THEN** they are signed in and `/pricing` opens

#### Scenario: Email of a Google account
- **WHEN** someone registers with the email of an existing Google account
- **THEN** no account is created and the form points to the Google button

### Requirement: Password guessing is limited
Ten wrong passwords in a row SHALL lock the account for 15 minutes, and one address SHALL get at most about 20 requests a minute. A wrong email and a wrong password SHALL give the same answer.

#### Scenario: Locked account
- **WHEN** the right password is entered after ten wrong ones
- **THEN** sign-in is refused until 15 minutes have passed

### Requirement: Unverified emails carry no rights
A password account SHALL never pass the admin check, whatever its email, and SHALL NOT be offered or sent reminder emails.

#### Scenario: Someone registers with the owner's email
- **WHEN** a password account carries an email from the admin allowlist
- **THEN** `/admin` and the admin API answer not found
