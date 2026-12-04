# 0002. Per-user ownership of study data in D1

- Status: accepted
- Date: 2026-12-04

## Context

All D1 study tables were global and the `/api/study/*` routes needed no sign-in, so anyone
could read or delete everyone's data. Repertoire ids are generated on the client, and the
seed repertoires use the same fixed ids in every browser, so ids are unique only per user.

## Decision

- Every study table except `study_nodes` gets `user_id`; keys become `(user_id, id)` and
  foreign keys `(user_id, repertoire_id)`. `study_nodes` (one row per position) stays shared.
- Migration `0001_user_ownership.sql` rebuilds the five tables, copying existing rows to owner
  `__legacy__`. The owner claims them by hand with `scripts/claim-legacy-data.sql`.
- `schema.sql` is replaced by wrangler migrations in `migrations/`.
- All study queries live in `lib/db/studyRepository.ts` and take the user id explicitly.

## Consequences

- Signed-out users work from IndexedDB only.
- Every new query must filter by `user_id`; tests in `lib/db/__tests__/` run the real
  migrations against node:sqlite.
- Sharing a repertoire between users would need a new design (out of scope).
