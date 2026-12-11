-- 0005: discount codes the admin creates (percent off), entered at checkout.
-- Additive only: a new table and two nullable columns on payment_orders.
-- The discounted price is always computed on the server from the code; the client never sends an amount.

CREATE TABLE IF NOT EXISTS promo_codes (
  code TEXT PRIMARY KEY,
  percent INTEGER NOT NULL CHECK(percent BETWEEN 1 AND 95),
  -- Paid orders allowed with this code; NULL = no limit.
  max_uses INTEGER CHECK(max_uses IS NULL OR max_uses > 0),
  expires_at INTEGER,
  active INTEGER NOT NULL DEFAULT 1 CHECK(active IN (0, 1)),
  note TEXT,
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL
);

ALTER TABLE payment_orders ADD COLUMN promo_code TEXT;
-- Price before the code, to show the saving and reconcile.
ALTER TABLE payment_orders ADD COLUMN list_amount INTEGER;
CREATE INDEX IF NOT EXISTS payment_orders_promo ON payment_orders (promo_code, status);
