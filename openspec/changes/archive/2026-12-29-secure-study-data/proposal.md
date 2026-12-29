## Why

The `/api/study/*` routes need no sign-in and every row in D1 is global, so anyone on the
internet can read, overwrite or delete every user's repertoires, cards and deviations.
The OAuth flow also does not check `state` (login CSRF), and the Lichess explorer proxy
lends the server's `LICHESS_API_TOKEN` to anonymous callers.

## What Changes

- **BREAKING**: `/api/study/repertoires`, `/moves`, `/cards`, `/deviations` require a Google
  session (401 otherwise) and only see the caller's own data. Signed-out users keep working
  from IndexedDB only.
- **BREAKING**: D1 rows are owned by a user. A migration rebuilds `study_repertoires`,
  `study_edges`, `study_cards`, `study_review_logs`, `study_deviations` with a `user_id`
  column and per-user keys; existing rows move to owner `__legacy__` until claimed.
- `schema.sql` is replaced by wrangler migrations in `migrations/` (baseline + ownership).
- The server rejects moves that are not legal from the given position.
- When a repertoire exists only locally, the client uploads it on the first 404 and retries,
  so seeded and offline-created repertoires still sync.
- OAuth `state` is stored in a short-lived cookie and verified on callback.
- The explorer proxy uses the server Lichess token only for signed-in users; the `token`
  query parameter is removed (header only).
- API errors no longer echo internal error text; baseline security headers are added.
- `npm audit fix` (non-breaking): next 16.5.0, wrangler 4.171, @opennextjs/cloudflare 1.20.19.

Out of scope: per-user Lichess tokens on the server, rate limiting, CSP, sharing
repertoires between users, multi-device conflict resolution.

## Capabilities

### New Capabilities

_None._

### Modified Capabilities

- `data-persistence`: per-user ownership, migrations instead of schema.sql, lazy repertoire upload.
- `auth`: OAuth state verification; API routes require a session.
- `repertoire-dag`: server-side legality check for recorded moves.

## Impact

- Hot files: `schema.sql` (deleted → `migrations/`), `package.json`/`package-lock.json`
  (audit fix), `wrangler.jsonc`. Not touched: `types/chess.ts`, `lib/db/index.ts`.
- Code: `app/api/study/*`, `app/api/auth/*`, `app/api/lichess/explorer`, `lib/auth/`,
  `lib/db/client.ts`, new `lib/db/ownership.ts`, `lib/chess/moveValidation.ts`, `next.config.ts`.
- Ops: run `npx wrangler d1 migrations apply chess-compass-db --remote`, then claim legacy
  data for the owner's Google account (see design.md).
- No new runtime dependency.
