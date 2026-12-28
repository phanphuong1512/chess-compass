-- 0011: personal invite codes and one-time gifts of Premium days (a paid referral, the first feedback).
-- Additive only: two new tables and one nullable column on payment_orders.

CREATE TABLE IF NOT EXISTS referral_codes (
  user_id TEXT PRIMARY KEY,
  code TEXT NOT NULL UNIQUE,
  created_at INTEGER NOT NULL
);

-- One row per gift. (kind, source_key) makes a gift happen once: for 'referral' the source is the friend
-- who paid, for 'feedback' the sender. Kept when an account is deleted, like payment_orders, so that
-- deleting and signing up again does not earn the same gift twice.
CREATE TABLE IF NOT EXISTS premium_grants (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  kind TEXT NOT NULL CHECK(kind IN ('referral', 'feedback')),
  source_key TEXT NOT NULL,
  days INTEGER NOT NULL,
  created_at INTEGER NOT NULL,
  UNIQUE (kind, source_key)
);
CREATE INDEX IF NOT EXISTS premium_grants_user ON premium_grants (user_id, kind);

-- Who invited the buyer, when the order was priced with an invite code.
ALTER TABLE payment_orders ADD COLUMN referrer_id TEXT;
