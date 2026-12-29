## Why
On 2026-12-29 24 people had created an order and 8 had paid; 58 people with due reviews had been away for two days or more.
Nothing tells either group to come back. The owner asked for both reminders.

## What Changes
- In the app: a notice offers to finish a checkout that was opened and left, and `/pricing?checkout=<plan>` opens it.
- By email, once a day: an order left unpaid, and reviews that are due while the person is away. At most one email a day,
  one review email a week, three in a row without a visit; one checkout email a month.
- A signed unsubscribe link in every email (with one-click unsubscribe) and a switch in Settings.
- Off for everyone until they turn it on in Settings or in a one-time notice after a finished session (owner, 2026-12-29).
- The emails stay off until `RESEND_API_KEY` and `EMAIL_FROM` are set (docs/EMAIL.md).

Not included: push notifications, newsletters, discounts in reminders, open or click tracking, English emails.

## Impact
Migrations 0012 and 0013 (additive), `worker.mjs` (new Worker entry around OpenNext's, with a cron trigger), `lib/email/*`,
`app/api/email/unsubscribe`, `app/api/account/email-reminders`, checkout, pricing and settings UI. No new dependency.
