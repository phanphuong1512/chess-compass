## Context

Repertoire ids are generated on the client, and the three seed repertoires use fixed ids
(`rep_vienna`, `rep_white_e4`, `rep_black_sicilian`) in every browser. Card ids are
`card_<nodeId>_<repertoireId>`. So ids are only unique per user, not globally.

## Decisions

1. **Ownership by composite keys, not id prefixes.** Tables get `user_id TEXT NOT NULL`
   and keys become `(user_id, id)`; foreign keys become `(user_id, repertoire_id)` →
   `study_repertoires(user_id, id)` with `ON DELETE CASCADE`. Client ids stay unchanged,
   two users can both own `rep_vienna`, and every query filters by `user_id`.
   Rejected: prefixing ids with the user id (leaks into every id, needs translation in
   and out of every route).
2. **`study_nodes` stays global.** A node is a normalized FEN with no user data in it
   (comments are never written by the API). `GET /moves` returns only nodes the caller's
   edges or cards reference.
3. **Migrations replace `schema.sql`.** `migrations/0000_baseline.sql` is the old schema
   verbatim (idempotent, so applying it to the existing database is a no-op).
   `0001_user_ownership.sql` rebuilds the five tables, copies rows with
   `user_id = '__legacy__'`, and moves the `users` table out of the OAuth callback.
4. **Legacy data is claimed by hand.** No automatic claim, because the first person to
   sign in would get everything. Claim with:
   ```sql
   PRAGMA defer_foreign_keys = true;
   UPDATE study_repertoires SET user_id = '<google sub>' WHERE user_id = '__legacy__';
   UPDATE study_edges       SET user_id = '<google sub>' WHERE user_id = '__legacy__';
   UPDATE study_cards       SET user_id = '<google sub>' WHERE user_id = '__legacy__';
   UPDATE study_review_logs SET user_id = '<google sub>' WHERE user_id = '__legacy__';
   UPDATE study_deviations  SET user_id = '<google sub>' WHERE user_id = '__legacy__';
   ```
   The Google `sub` is `users.id` for the owner's email after they sign in once.
5. **Lazy repertoire upload.** Write routes answer 404 `{ error: 'repertoire_not_found' }`
   when the repertoire is not the caller's. The client then POSTs the repertoire from
   IndexedDB and retries once. This covers seeds and repertoires made while signed out.
6. **OAuth state** is a random 32-byte hex value in an httpOnly, `sameSite=lax`, 10-minute
   cookie `cc_oauth_state`, compared on callback and then cleared.

## Risks / Trade-offs

- Until legacy data is claimed, the owner sees an empty server list; the app falls back to
  IndexedDB, so nothing is lost locally.
- Signed-out users get no server sync at all (by design).
