## MODIFIED Requirements

### Requirement: Schema changes go through schema.sql
The system SHALL define the D1 schema as ordered wrangler migrations in `migrations/`, applied with `wrangler d1 migrations apply`. A migration that rebuilds a table SHALL copy its existing rows.

#### Scenario: Reapply schema
- **WHEN** migrations are applied to a database that already has every migration
- **THEN** nothing is changed and no data is lost

## ADDED Requirements

### Requirement: Study API requires a signed-in user
The system SHALL answer 401 on every `/api/study/*` route when the request has no valid session.

#### Scenario: Signed-out request
- **WHEN** a request without a valid `cc_session` cookie calls `GET /api/study/repertoires`
- **THEN** the response status is 401 and no data is returned

### Requirement: Study data is owned by one user
The system SHALL store a `user_id` on every repertoire, edge, card, review log and deviation, and SHALL read, update and delete only rows owned by the caller.

#### Scenario: Another user's repertoire
- **WHEN** user B deletes or writes to a repertoire id that only user A owns
- **THEN** user A's data is unchanged

#### Scenario: Same client id for two users
- **WHEN** users A and B both create a repertoire with id `rep_vienna`
- **THEN** each has their own repertoire and neither sees the other's

### Requirement: Local-only repertoires are uploaded on demand
The system SHALL answer 404 with `repertoire_not_found` when a write names a repertoire the caller does not own, and the client SHALL then upload that repertoire from IndexedDB and retry once.

#### Scenario: Seeded repertoire edited after sign-in
- **WHEN** a signed-in user adds a move to a seeded repertoire that exists only in IndexedDB
- **THEN** the repertoire is created on the server and the move is saved
