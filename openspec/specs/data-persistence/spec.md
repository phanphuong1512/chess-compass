# data-persistence Specification

## Purpose
Persist repertoires, moves, SRS cards and deviations locally for offline use and in Cloudflare D1 for durability. Local store: Dexie in `lib/db/index.ts`. Remote: D1 via `/api/study/*` routes, schema in `schema.sql`, client in `lib/db/client.ts`.

## Requirements

### Requirement: Local-first storage
The system SHALL store a signed-in user's repertoires, nodes, edges, cards, review logs, deviations, games and game reviews in IndexedDB so the app keeps working when the server is unreachable. When the server answers 401, the client SHALL treat the account as empty and SHALL NOT show data from the browser cache.

#### Scenario: Remote unavailable
- **WHEN** a signed-in user's request to the D1 API fails with a network error or a 5xx status
- **THEN** the app keeps working from the IndexedDB copy

#### Scenario: Server save fails for a new repertoire
- **WHEN** a signed-in user creates a repertoire and the server answers 500
- **THEN** the repertoire is kept in IndexedDB and stays visible

#### Scenario: Signed-out visitor
- **WHEN** the D1 API answers 401
- **THEN** the client shows no repertoires, moves, cards or deviations

### Requirement: D1 is the remote store
The system SHALL expose repertoires, moves, cards and deviations through `/api/study/repertoires`, `/api/study/moves`, `/api/study/cards` and `/api/study/deviations`, backed by the D1 tables in `schema.sql`.

#### Scenario: Database binding missing
- **WHEN** no D1 database is available to an API route
- **THEN** the route responds with status 503

### Requirement: Successful remote reads refresh the local cache
The system SHALL write data fetched from D1 into IndexedDB.

#### Scenario: Fetch repertoires
- **WHEN** repertoires are fetched from D1 successfully
- **THEN** each repertoire is stored in IndexedDB

### Requirement: Schema changes go through schema.sql
The system SHALL define the D1 schema as ordered wrangler migrations in `migrations/`, applied with `wrangler d1 migrations apply`. A migration that rebuilds a table SHALL copy its existing rows.

#### Scenario: Reapply schema
- **WHEN** migrations are applied to a database that already has every migration
- **THEN** nothing is changed and no data is lost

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

### Requirement: Graph download only when it changed
The server SHALL keep a revision number per user, raised by every write to the user's moves or cards.
On load the app SHALL ask for that number and use its IndexedDB copy of the graph while the number is
the one it last downloaded; otherwise it SHALL download the graph again and replace its copy.

#### Scenario: Reopening the app with nothing changed
- **WHEN** the user reloads the app and no move or card changed on the server since the last download
- **THEN** the graph comes from IndexedDB and is not downloaded

#### Scenario: Changed on another device
- **WHEN** the user reviewed cards on another device since the last download
- **THEN** the next load downloads the graph and shows those reviews

### Requirement: Graph downloaded in pages
A full graph download SHALL be split into pages of at most 1,500 moves (per repertoire, with the
positions they touch) and 1,500 cards, so no single request serialises the whole graph.

#### Scenario: Large repertoire
- **WHEN** a user with 6,000 moves in one repertoire loads the app on a new device
- **THEN** the moves arrive in 4 requests and the app shows the full repertoire
