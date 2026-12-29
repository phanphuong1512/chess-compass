## Context

Free plan: 10 ms CPU per request, 100,000 requests a day, D1 5 M rows read and 100,000 rows written
a day (every index entry written counts as a row). Numbers in proposal.md.

## Decisions

### XP from a trigger-kept daily table
A trigger keeps `study_xp_days` correct for every write path (API, tests, older clients) with no app
code. Its count of the card's logs that day reads that card's few logs through
`(user_id, card_id)`. No delete trigger: recounting a day per deleted log is quadratic for a big
delete, and XP earned should not vanish. Alternative rejected: caching the scans longer (still
millions of rows per rebuild, and stale).

### Revision instead of timestamps
`updated_at` columns would need a rebuild of three tables and still a scan to find changes. A
per-user counter costs one row written per write request and one row read per app load. Only card
writes advance the client's stored revision (the card is already in IndexedDB); move writes,
failures and other devices make the next load download the graph again, so the copy can never
silently miss a change.

### Pages per repertoire
Edges are paged by `(user_id, repertoire_id, id)` (the existing index ends in the rowid) and cards by
their primary key, so a page reads only its rows. 1,500 rows keep a request at a few ms of CPU.

### Indexes dropped
`(user_id, from_node_id, repertoire_id)` duplicates the UNIQUE index prefix; `(user_id, to_node_id,
repertoire_id)`, `(user_id, node_id, repertoire_id)` (both from 0009) and `(user_id, due_date)` serve
no frequent query. Edge inserts go from ~5 to ~3 rows written.

## Risks

- A client that never sends `rev` keeps using the one-shot download (old tabs right after deploy).
- If the trigger were missing remotely, the leaderboard would show no XP: applying 0010 is a deploy
  step, and the migration fills the table from existing logs.
