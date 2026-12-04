# auth Specification

## Purpose
Let users sign in with Google and keep a signed session cookie. Implemented in `lib/auth/index.ts`, `lib/auth/useAuth.ts` and `app/api/auth/*`.

## Requirements

### Requirement: Google OAuth sign-in
The system SHALL sign users in with Google OAuth using `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET` from the environment or Cloudflare secrets.

#### Scenario: Successful callback
- **WHEN** Google redirects back to `/api/auth/callback/google` with a valid code
- **THEN** a session cookie is set and the user is redirected into the app

### Requirement: Signed session cookie
The system SHALL store the session in the `cc_session` cookie as an HS256 JWT containing id, email, name and picture, valid for 30 days and signed with `AUTH_SECRET`.

#### Scenario: Tampered cookie
- **WHEN** the session cookie's signature does not verify
- **THEN** the user is treated as signed out

### Requirement: Current user endpoint
The system SHALL return the signed-in user from `/api/auth/me` and SHALL clear the session on `/api/auth/logout`.

#### Scenario: Sign out
- **WHEN** a user calls the logout endpoint
- **THEN** the session cookie is cleared
