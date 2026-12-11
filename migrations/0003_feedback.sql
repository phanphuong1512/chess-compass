-- 0003: in-app feedback messages, read by the owner on /admin.
-- Additive only: a new table, nothing existing is touched.

CREATE TABLE IF NOT EXISTS feedback (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id TEXT NOT NULL,
  category TEXT NOT NULL CHECK(category IN ('bug', 'idea', 'other')),
  message TEXT NOT NULL,
  page TEXT,
  created_at INTEGER NOT NULL,
  resolved_at INTEGER
);

CREATE INDEX IF NOT EXISTS feedback_created ON feedback (created_at);
CREATE INDEX IF NOT EXISTS feedback_user_time ON feedback (user_id, created_at);
