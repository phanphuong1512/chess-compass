## Decisions
- An invite code goes through the existing discount-code field and pricing, so the server stays the only place that prices an
  order. An admin code with the same name wins. The two cannot be combined.
- The reward follows a payment, not a sign-up, so extra Google accounts earn a referrer nothing by themselves.
- `premium_grants` is unique on (kind, source), which makes each gift happen once under webhook retries. It outlives a
  deleted account, like `payment_orders`.
- The referral gift is in the same batch as the payment; the feedback gift runs after the message is stored, so a failed
  gift never loses a message and the next message retries it.
- The code from a link is kept in localStorage because Google sign-in drops the query string.

## Risks
- The feedback gift is given without review, so one person with several Google accounts can earn several free months.
