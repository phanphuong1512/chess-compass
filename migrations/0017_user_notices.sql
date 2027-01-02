-- 0017: a message from the owner to one account, shown once in a dialog.
-- Additive only: a new table, nothing existing is touched.

CREATE TABLE IF NOT EXISTS user_notices (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id TEXT NOT NULL,
  title TEXT NOT NULL,
  body TEXT NOT NULL,
  created_at INTEGER NOT NULL,
  seen_at INTEGER
);

CREATE INDEX IF NOT EXISTS user_notices_unseen ON user_notices (user_id) WHERE seen_at IS NULL;
