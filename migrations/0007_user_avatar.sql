-- 0007: avatar choice for the leaderboard.
-- NULL shows the Google picture; otherwise an animal avatar id chosen in Settings.
-- Additive only: existing rows are untouched.

ALTER TABLE users ADD COLUMN avatar TEXT;
