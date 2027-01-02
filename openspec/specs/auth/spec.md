# auth Specification

## Purpose
Let users sign in with Google, or with email and password, and keep a signed session cookie. Implemented in `lib/auth/index.ts`, `lib/auth/useAuth.ts` and `app/api/auth/*`.

## Requirements

### Requirement: Sign-in with Google
The system SHALL offer Google OAuth sign-in, using `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET` from the environment or Cloudflare secrets.

#### Scenario: Successful callback
- **WHEN** Google redirects back to `/api/auth/callback/google` with a valid code
- **THEN** a session cookie is set and the user is redirected into the app

### Requirement: Signed session cookie
The system SHALL store the session in the `cc_session` cookie as an HS256 JWT containing id, email, name and picture, valid for 30 days and signed with `AUTH_SECRET`.

#### Scenario: Tampered cookie
- **WHEN** the session cookie's signature does not verify
- **THEN** the user is treated as signed out

### Requirement: Auth fails closed without configuration
The system SHALL NOT contain built-in default secrets. When `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` or `AUTH_SECRET` is missing, it SHALL refuse to start sign-in and SHALL treat every session cookie as invalid.

#### Scenario: AUTH_SECRET missing
- **WHEN** `AUTH_SECRET` is not set and a user starts Google sign-in
- **THEN** the user is redirected home with `auth_error=auth_not_configured` and no session is issued

#### Scenario: Existing cookie without a configured secret
- **WHEN** a request carries a `cc_session` cookie but `AUTH_SECRET` is not set
- **THEN** the user is treated as signed out

### Requirement: Current user endpoint
The system SHALL return the signed-in user from `/api/auth/me` and SHALL clear the session on `/api/auth/logout`.

#### Scenario: Sign out
- **WHEN** a user calls the logout endpoint
- **THEN** the session cookie is cleared

### Requirement: Study data needs sign-in
The system SHALL show a sign-in card instead of My Repertoire, Statistics and Achievements to a signed-out visitor, and SHALL ask to sign in instead of writing anything when a signed-out visitor creates a repertoire, adds a library course, adds a line or adds a deviation to training. Nothing SHALL ever require payment.

#### Scenario: Signed-out visitor opens My Repertoire
- **WHEN** a visitor without a session opens `/repertoire`
- **THEN** a card explains that repertoires are saved to the account and offers Google, and email and password

#### Scenario: Signed-out visitor adds a library course
- **WHEN** a visitor without a session adds a course from the Library
- **THEN** a dialog asks them to sign in and no repertoire is created

### Requirement: OAuth state is verified
The system SHALL send a random `state` with the Google authorization request, keep it in a short-lived httpOnly cookie, and SHALL reject a callback whose `state` does not match.

#### Scenario: Forged callback
- **WHEN** `/api/auth/callback/google` is called with a `state` that differs from the cookie
- **THEN** no session is issued and the user is redirected with `auth_error=invalid_state`

### Requirement: Server Lichess token is for signed-in users only
The system SHALL attach the server's `LICHESS_API_TOKEN` to explorer requests only for signed-in users, and SHALL accept a user's own token only in the `x-lichess-token` header.

#### Scenario: Anonymous explorer request
- **WHEN** a signed-out user calls `/api/lichess/explorer` without a token header
- **THEN** the request is forwarded without any Authorization header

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
