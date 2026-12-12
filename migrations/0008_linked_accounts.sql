-- 0008: the user's own Chess.com / Lichess accounts, kept on the server so they survive
-- signing out, another browser or another device; plus whether the user has been through onboarding.
-- Additive only.

CREATE TABLE IF NOT EXISTS linked_accounts (
  user_id TEXT NOT NULL,
  platform TEXT NOT NULL CHECK(platform IN ('lichess', 'chesscom')),
  username TEXT NOT NULL,
  -- lower-case username: one row per account whatever the case typed
  username_key TEXT NOT NULL,
  position INTEGER NOT NULL,
  created_at INTEGER NOT NULL,
  PRIMARY KEY (user_id, platform, username_key)
);

-- NULL = the user has not seen onboarding yet. Everyone who signed up before this migration
-- already uses the app, so they count as onboarded.
ALTER TABLE users ADD COLUMN onboarded_at INTEGER;
UPDATE users SET onboarded_at = created_at;
