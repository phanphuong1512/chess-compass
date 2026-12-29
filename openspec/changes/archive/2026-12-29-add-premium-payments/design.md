## Decisions

- **Prices live in code** (`lib/billing/plans.ts`), not the database: one reviewed source, served to
  the UI by `GET /api/payments/plans` so page and server never disagree.
- **Matching**: an order code is our prefix plus 8 characters from a 32-letter alphabet without
  0/O/1/I, found in `code + content + description` upper-cased and bounded by non-alphanumerics.
  A transfer without such a code is another project's or a plain transfer: answer 200 and store
  nothing. We never scan pending orders for substrings.
- **Exactly once**: `payment_orders.gateway_transaction_id` is UNIQUE; the paid update is
  conditional on `status IN ('pending','expired')`, and the Premium extension runs in the same D1
  batch, guarded by the order now carrying this transaction id. A second transaction for a paid
  order goes to `payment_unmatched` (`already_paid`) for a refund.
- **Late but full payments are honoured**: the money is real.
- **Lifetime** is stored as an expiry in year 9999, so `isPremium = expires > now` stays one rule.
- **Limits**: lines are end positions per repertoire (`lib/billing/lines.ts`); moves that do not
  raise the count are always allowed, so nobody is locked out of editing. Scout and game review run
  in the browser, so they claim a monthly slot from `POST /api/usage` first; the same player or
  game counts once a month. Linked accounts live in localStorage, so that limit is checked in the
  browser from the server's plan.
- **Times** are INTEGER milliseconds (UTC) like every other table.
- **No foreign key** from payment tables to users: money records outlive a deleted account.
