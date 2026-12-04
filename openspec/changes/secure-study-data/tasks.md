## 1. Database

- [x] 1.1 Move `schema.sql` to `migrations/0000_baseline.sql`; set `migrations_dir` in `wrangler.jsonc`
- [x] 1.2 Write `migrations/0001_user_ownership.sql` (rebuild five tables with `user_id`, `users` table)
- [x] 1.3 Test the migrations with node:sqlite: data preserved as `__legacy__`, same repertoire id for two users, cascade delete

## 2. Server

- [x] 2.1 `requireUser()` helper returning 401 when signed out
- [x] 2.2 Ownership helper and `user_id` filter on every query in `/api/study/*`
- [x] 2.3 Legal-move check for `POST /api/study/moves` (with tests)
- [x] 2.4 Remove `details` from error responses
- [x] 2.5 OAuth `state` cookie set and verified; drop inline `CREATE TABLE users`
- [x] 2.6 Explorer proxy: header-only client token, server token only for signed-in users
- [x] 2.7 Security headers in `next.config.ts`

## 3. Client

- [x] 3.1 Upload a local-only repertoire on `repertoire_not_found` and retry once

## 4. Wrap-up

- [x] 4.1 `npm audit fix` (non-breaking)
- [x] 4.2 Update `AGENTS.md`, `openspec/config.yaml`, ADR 0002
- [x] 4.3 `npm run check` and `npm run build:next` pass

## Notes

- Verified: migrations applied on local D1 (wrangler/miniflare), including an existing
  pre-migration database with data; claim script tested; end-to-end API checks with two
  signed-in users; app loads signed out.
- Also fixed: `GET /api/auth/logout` removed (cross-site logout), Google userinfo without
  `sub` rejected, `/api/lichess/study` only accepts lichess study URLs or ids.
- After merge: archive this change, then update the `Purpose` line of
  `openspec/specs/data-persistence/spec.md` (it still mentions `schema.sql`).
