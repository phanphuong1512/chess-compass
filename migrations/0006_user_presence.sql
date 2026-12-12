-- 0006: presence for the admin dashboard. Additive only.
-- users.last_seen_at: last heartbeat from an open, visible tab (ms since epoch, UTC).
-- user_visit_days: one row per user per local day (UTC+7) with an open tab, and the seconds the
-- tab was open and visible that day. No page URLs or content are stored.

ALTER TABLE users ADD COLUMN last_seen_at INTEGER;

CREATE TABLE IF NOT EXISTS user_visit_days (
  user_id TEXT NOT NULL,
  day TEXT NOT NULL,
  first_at INTEGER NOT NULL,
  last_at INTEGER NOT NULL,
  active_seconds INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (user_id, day)
);
CREATE INDEX IF NOT EXISTS user_visit_days_day ON user_visit_days (day);
