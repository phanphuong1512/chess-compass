-- 0014: one row per scoresheet photo that was read, for the monthly free limit and the daily cost guard.
-- No photo, name or move is stored. Additive only. usage_events has a CHECK on kind, so this is its own table.
CREATE TABLE IF NOT EXISTS scoresheet_scans (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id TEXT NOT NULL,
  created_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_scoresheet_scans_user ON scoresheet_scans(user_id, created_at);
