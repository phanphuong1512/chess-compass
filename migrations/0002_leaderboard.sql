-- 0002: opt-in public leaderboard.
-- A user appears on the leaderboard only after choosing a public name; NULL keeps them private.
-- Additive only: existing rows are untouched.

ALTER TABLE users ADD COLUMN leaderboard_name TEXT;

CREATE UNIQUE INDEX IF NOT EXISTS users_leaderboard_name_unique
  ON users (lower(leaderboard_name))
  WHERE leaderboard_name IS NOT NULL;

CREATE INDEX IF NOT EXISTS study_review_logs_user_time
  ON study_review_logs (user_id, reviewed_at);
