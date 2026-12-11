-- 0004: Premium plans paid by VietQR bank transfer, confirmed by SePay webhooks,
-- plus monthly usage counters for the free-plan limits.
-- Additive only: new columns default to the free plan, new tables start empty.
-- Times are INTEGER milliseconds since the epoch (UTC), like every other table here.

ALTER TABLE users ADD COLUMN plan TEXT NOT NULL DEFAULT 'free';
ALTER TABLE users ADD COLUMN premium_expires_at INTEGER;

-- user_id has no foreign key on purpose: payment records outlive a deleted account,
-- so the owner can still reconcile the bank statement.
CREATE TABLE IF NOT EXISTS payment_orders (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id TEXT NOT NULL,
  order_code TEXT NOT NULL UNIQUE,
  plan TEXT NOT NULL,
  amount INTEGER NOT NULL,
  status TEXT NOT NULL CHECK(status IN ('pending', 'paid', 'expired', 'underpaid')),
  gateway_transaction_id TEXT UNIQUE,
  paid_amount INTEGER,
  raw_webhook TEXT,
  expires_at INTEGER NOT NULL,
  paid_at INTEGER,
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS payment_orders_user ON payment_orders (user_id, status, plan);

-- Incoming transfers that carry this project's order prefix but match no payable order.
-- Transfers without the prefix (other projects on the same bank account) are never stored.
CREATE TABLE IF NOT EXISTS payment_unmatched (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  gateway_transaction_id TEXT NOT NULL UNIQUE,
  order_code TEXT,
  amount INTEGER NOT NULL,
  reason TEXT NOT NULL,
  raw_webhook TEXT NOT NULL,
  created_at INTEGER NOT NULL
);

-- One row per counted use in a calendar month (UTC), e.g. one scouted player.
-- Using the same subject again in that month is free.
CREATE TABLE IF NOT EXISTS usage_events (
  user_id TEXT NOT NULL,
  kind TEXT NOT NULL CHECK(kind IN ('scout', 'game_review')),
  period TEXT NOT NULL,
  subject TEXT NOT NULL,
  created_at INTEGER NOT NULL,
  PRIMARY KEY (user_id, kind, period, subject)
);
