-- 0012: reminder emails: who opted out, and what was sent (so nobody is reminded too often).
-- Additive only: one column with a default and one new table.

ALTER TABLE users ADD COLUMN email_opt_out INTEGER NOT NULL DEFAULT 0;

CREATE TABLE IF NOT EXISTS email_log (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id TEXT NOT NULL,
  kind TEXT NOT NULL CHECK(kind IN ('checkout', 'review')),
  sent_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS email_log_user ON email_log (user_id, kind, sent_at);
