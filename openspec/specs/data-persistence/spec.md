# data-persistence Specification

## Purpose
Persist repertoires, moves, SRS cards and deviations locally for offline use and in Cloudflare D1 for durability. Local store: Dexie in `lib/db/index.ts`. Remote: D1 via `/api/study/*` routes, schema in `schema.sql`, client in `lib/db/client.ts`.

## Requirements

### Requirement: Local-first storage
The system SHALL store repertoires, nodes, edges, cards, review logs, deviations, games and game reviews in IndexedDB so the app works offline.

#### Scenario: Remote unavailable
- **WHEN** a request to the D1 API fails
- **THEN** the app keeps working from the IndexedDB copy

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
The system SHALL define every D1 table and index in `schema.sql` with `IF NOT EXISTS`, so the schema can be applied repeatedly.

#### Scenario: Reapply schema
- **WHEN** `schema.sql` is executed against a database that already has the tables
- **THEN** it succeeds without dropping data
