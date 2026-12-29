-- 0013: reminder emails go only to people who turned them on (owner, 2026-12-29). The time is kept as the
-- record of consent; NULL is off. Additive only: users.email_opt_out from 0012 is no longer read.
ALTER TABLE users ADD COLUMN email_opt_in_at INTEGER;
