-- 0015: daily usage counts for the admin page "What to improve". Additive only.
-- One row per day, account, event and subject; n is the number of tab sessions.
-- Signed-out use has user_id '' (a total, no visitor id). Names come from lib/usage/events.ts.
CREATE TABLE IF NOT EXISTS product_events (
  day TEXT NOT NULL,
  user_id TEXT NOT NULL DEFAULT '',
  kind TEXT NOT NULL,
  subject TEXT NOT NULL,
  n INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (day, kind, subject, user_id)
) WITHOUT ROWID;
CREATE INDEX IF NOT EXISTS product_events_user ON product_events (user_id);
