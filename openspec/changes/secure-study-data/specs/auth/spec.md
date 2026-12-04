## ADDED Requirements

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
