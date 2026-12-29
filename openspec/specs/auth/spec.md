# auth Specification

## Purpose
Let users sign in with Google and keep a signed session cookie. Implemented in `lib/auth/index.ts`, `lib/auth/useAuth.ts` and `app/api/auth/*`.

## Requirements

### Requirement: Google OAuth sign-in
The system SHALL sign users in with Google OAuth only, using `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET` from the environment or Cloudflare secrets. There is no other sign-in method.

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
The system SHALL show a Google sign-in card instead of My Repertoire, Statistics and Achievements to a signed-out visitor, and SHALL start Google sign-in instead of writing anything when a signed-out visitor creates a repertoire, adds a library course, adds a line or adds a deviation to training. Nothing SHALL ever require payment.

#### Scenario: Signed-out visitor opens My Repertoire
- **WHEN** a visitor without a session opens `/repertoire`
- **THEN** a card explains that repertoires are saved to the account and offers Sign in with Google

#### Scenario: Signed-out visitor adds a library course
- **WHEN** a visitor without a session adds a course from the Library
- **THEN** Google sign-in starts and no repertoire is created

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
