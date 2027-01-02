-- 0016: sign-in with email and password. Additive only. One row per password account; its users row has an id
-- starting with 'pw_'. hash = SHA-256(salt || key), where key is stretched from the password in the browser
-- (lib/auth/password.ts). The password itself never reaches the server.
CREATE TABLE IF NOT EXISTS password_accounts (
  email TEXT PRIMARY KEY, -- trimmed, lower case
  user_id TEXT NOT NULL UNIQUE,
  salt TEXT NOT NULL,
  hash TEXT NOT NULL,
  tries INTEGER NOT NULL DEFAULT 0, -- failed sign-ins since the last good one
  locked_until INTEGER NOT NULL DEFAULT 0,
  created_at INTEGER NOT NULL
);
