## Why

Chess Compass is now a commercial product (ADR 0004). The owner wants a Premium plan paid by
VietQR bank transfer, confirmed automatically by SePay, on a bank account shared with another
project (order codes `ITV…`).

## What Changes

- Plans (owner's prices): 20.000đ / 1 month, 100.000đ / 6 months, 200.000đ / 12 months,
  300.000đ / lifetime. One server table prices every order; clients send only a plan id.
- Free-plan limits, enforced on the server: 500 repertoire lines, 5 scouted players and 10
  Stockfish game reviews a month; 2 linked game accounts (10 with Premium).
- `/pricing` page, checkout dialog (QR, bank details with copy, countdown, live status),
  Settings → Billing (plan, expiry, this month's usage), upgrade dialog on any limit.
- SePay webhook with API-key auth, idempotent per transaction, ignoring other projects' transfers.
- Sign-in can return to the page it started from (`returnTo`), so "Pay" survives signing in.

## Impact

- New migration `0004_payments.sql` (additive): users.plan, users.premium_expires_at,
  payment_orders, payment_unmatched, usage_events.
- New env vars (secrets): SEPAY_*, PAYMENT_ORDER_PREFIX, PAYMENT_ORDER_TTL_MINUTES.
- New code: `lib/billing/*`, `app/api/payments/*`, `app/api/usage`, pricing/checkout UI.
- No new dependency.
