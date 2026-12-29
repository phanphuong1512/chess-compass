## Why
The owner asked for invite codes for friends and family, a free month for a user's first feedback, and other marketing
tactics where they fit (2026-12-28).

## What Changes
- Every signed-in user has an invite link (`/?ref=CODE`). A friend gets an extra 10% off their first plan; the referrer gets
  30 days of Premium when that first payment arrives, once per friend.
- A user's first feedback earns 30 days of Premium, once per account.
- Marketing kept honest and quiet: the invite is offered right after a payment, invited visitors see their discount on the
  pricing page, and Premium users are told, until they close it, when their plan ends within 7 days (nothing renews by itself).

Not included: paid ads, email campaigns, invented reviews, fake countdowns or stock.

## Impact
- `migrations/0011_rewards.sql` (hot file, additive): `referral_codes`, `premium_grants`, `payment_orders.referrer_id`.
  Apply before deploy.
- `lib/billing/rewards.ts`, `rewardRules.ts`, `promoCodes.ts`, `paymentRepository.ts`; `GET /api/rewards`, `POST /api/feedback`.
- `InviteCard`, `RenewNotice`, checkout, pricing, settings, sidebar and feedback UI; Vietnamese texts.
