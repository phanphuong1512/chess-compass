# Payments (Premium by VietQR + SePay)

Premium is paid by bank transfer. The money goes straight to the owner's bank account; SePay only
reads the account's transactions and calls our webhook. The bank account and the SePay account are
**shared with another project whose order codes start with `ITV`**: our webhook receives that
project's transactions too and ignores them without storing anything.

## Flow

```
User presses "Pay"            POST /api/payments/orders {plan}
        │                     → server prices the plan from lib/billing/plans.ts (never from the client)
        │                     → order CO + 8 chars, status pending, expires in 30 min
        ▼
Checkout dialog               VietQR image (qr.sepay.vn) + bank details + transfer note (= order code)
        │                     polls GET /api/payments/orders/{code} every 3 s (15 s in a hidden tab)
        ▼
User scans and pays in their banking app
        │
        ▼
Bank ──► SePay ──► POST /api/payments/sepay-webhook   (HMAC X-SePay-Signature or Authorization: Apikey <key>)
                         │ 1. signature/key checked constant-time → 401 if wrong, 503 if not configured
                         │ 2. not incoming / other account      → 200, ignored
                         │ 3. no "CO" + 8 code in code/content/description → 200, ignored, NOT stored
                         │    (this is how ITV transfers are skipped)
                         │ 4. transaction id already seen       → 200, skipped (SePay retries are harmless)
                         │ 5. unknown code / already paid       → stored in payment_unmatched, 200
                         │ 6. less than the price               → order underpaid, no Premium, 200
                         │ 7. paid in full (also when late)     → order paid + Premium extended, in one batch
                         ▼
users.premium_expires_at = max(now, current expiry) + plan days   (lifetime = never expires)
        │
        ▼
Dialog sees "paid" → refreshes /api/auth/me → Premium shows at once, no reload
```

Every authenticated webhook call answers `200 {"success": true}`, also when ignored, so SePay does
not retry forever. Only a wrong key, missing configuration or a real server error answer otherwise.

## Plans and limits

Defined once in `lib/billing/plans.ts`; the pricing page reads them from `GET /api/payments/plans`.

| Plan id | Launch price | List price | Premium added |
|---|---|---|---|
| `premium_1m` | 18.000đ | 59.000đ | 30 days |
| `premium_3m` | 79.000đ | 129.000đ | 90 days |
| `premium_6m` | 99.000đ (6 for 5) | 999.000đ | 180 days |
| `premium_12m` | 199.000đ (12 for 10) | 1.999.000đ | 365 days |
| `premium_lifetime` | 299.000đ | 4.990.000đ | for good |

The launch price holds for the first `LAUNCH_SLOTS` (50) distinct users with a paid order
(`launchSlots()`), then new orders are priced at the list price; anyone who already paid keeps the
launch price. The 1-month list price (59.000đ) is the owner's; the others follow Chessbook Pro, the
closest repertoire trainer ($79.99 a year). An open order keeps the amount it was created with. Orders opened at the same time
as the 50th payment can still get the launch price, so the count can pass 50 by a few.

Free plan, enforced on the server (a 402 `PREMIUM_REQUIRED` answer opens the upgrade dialog):

| Limit | Free | Premium | Where |
|---|---|---|---|
| Repertoire lines | 500 | none | `POST /api/study/moves` (lines = end positions, `lib/billing/lines.ts`) |
| Players scouted per month | 5 | none | `POST /api/usage` kind `scout`, called before a scout runs |
| Stockfish game reviews per month | 10 | none | `POST /api/usage` kind `game_review`, called before a review runs |
| Linked game accounts | 2 | 10 | checked in the browser (accounts live in localStorage) |

Reviews, puzzles, endgames, the library and deviation checks are free for everyone. Over the line
cap a free user can still review and edit; only adding new lines is refused. Scouting and game
review run in the browser, so the monthly counters are a plan limit, not a security boundary.

## Environment variables

Locally in `.dev.vars` (git-ignored), in production as Cloudflare secrets
(`npx wrangler secret put <NAME>`). There are no defaults: while any is missing, the server logs
which one once, `/api/payments/orders` and the webhook answer 503, and the pricing page shows
"Payments open soon".

| Name | Example | Notes |
|---|---|---|
| `SEPAY_BANK_NAME` | `MBBank` | bank code as SePay names it |
| `SEPAY_ACCOUNT_NO` | — | receiving account number |
| `SEPAY_ACCOUNT_NAME` | `NGUYEN VAN A` | upper case, no accents |
| `SEPAY_WEBHOOK_API_KEY` | — | a new long random key, **not** the ITV project's |
| `PAYMENT_ORDER_PREFIX` | `CO` | letters A–Z; must not overlap `ITV` (checked at start-up) |
| `PAYMENT_ORDER_TTL_MINUTES` | `30` | 5 to 1440 |

## Database

`migrations/0004_payments.sql` (additive):

- `users.plan`, `users.premium_expires_at` (ms since epoch, UTC; lifetime = year 9999)
- `payment_orders`: one row per order; `gateway_transaction_id` is UNIQUE, which stops a
  transaction from being applied twice. No foreign key on `user_id` on purpose: payment records
  outlive a deleted account so the bank statement can still be reconciled.
- `payment_unmatched`: incoming transfers that carry our prefix but match no payable order
- `usage_events`: monthly scout and game-review counters (deleted with the account)

## Owner checklist

1. On SePay (the same account the ITV project uses), **Webhooks → Add a NEW webhook**:
   - URL: `https://chesscompass.app/api/payments/sepay-webhook` (public HTTPS, not localhost)
   - Event: incoming money only; pick the right bank account
   - Authentication: **HMAC-SHA256** (recommended, via `X-SePay-Signature` + `X-SePay-Timestamp`)
     or **API Key** (`Authorization: Apikey <key>`) → put the secret in `SEPAY_WEBHOOK_API_KEY` on the server
2. (Recommended) In SePay's payment-code settings add the prefix `CO` (keep `ITV`) so the webhook's
   `code` field is filled in.
3. Set every variable above on production (`npx wrangler secret put …`), apply the migration
   (`npx wrangler d1 migrations apply chess-compass-db --remote`), then deploy.
4. Buy the cheapest plan for real from another bank account. Check that the money arrives and that
   Premium turns on within a few tens of seconds. If it does not: look at the webhook call history
   on SePay (the HTTP code we answered) and at the Worker logs (`npx wrangler tail`): each webhook
   logs one line, e.g. `sepay tx=123 CO7K3QF9XA 20000: paid`.

### SePay setup with the SePay CLI

SePay's CLI (https://developer.sepay.vn/vi/agents/cli) can do steps 1 and 2 from a terminal. SePay's
own rules say every production write must be confirmed by the account owner in their terminal: an
agent must not add `--env production --yes` for you. Run these yourself.

```bash
npm install -g sepay-cli
sepay login                                   # opens my.sepay.vn, approve the device code
sepay bank-account list --env production      # note the xid of the receiving account
sepay paycode list --env production           # ITV's structure must stay as it is
sepay paycode create --env production --prefix CO --character-type NumberAndLetter --suffix-from 8 --suffix-to 8
openssl rand -hex 32 | tee /dev/tty | sepay webhook create --env production \
  --name chess-compass --url https://chesscompass.app/api/payments/sepay-webhook \
  --bank-mode single --bank-account <bank-account-xid> --event-type in \
  --auth-type apikey --secret -
```

The key printed by `openssl` is the value of `SEPAY_WEBHOOK_API_KEY` on Cloudflare; it is shown once,
put it straight into the Worker's secrets and nowhere else. Check `sepay paycode create --help` and
`sepay webhook create --help` first if a flag is refused (the CLI changes faster than this file).
After the first real payment: `sepay webhook logs --env production` shows the HTTP code we returned.

## Reconciliation

Underpaid orders and unmatched transfers (local: drop `--remote`):

```bash
npx wrangler d1 execute chess-compass-db --remote --command "SELECT o.order_code, u.email, o.plan, o.amount, o.paid_amount, datetime(o.updated_at/1000,'unixepoch') AS at FROM payment_orders o LEFT JOIN users u ON u.id = o.user_id WHERE o.status = 'underpaid' ORDER BY o.updated_at DESC"
```

```bash
npx wrangler d1 execute chess-compass-db --remote --command "SELECT gateway_transaction_id, order_code, amount, reason, datetime(created_at/1000,'unixepoch') AS at FROM payment_unmatched ORDER BY created_at DESC"
```

`reason` is `no_such_order` (mistyped code), `already_paid` (paid twice: refund one) or
`order_underpaid` (a top-up after an underpayment: grant by hand once the total is right).

Grant Premium by hand (days are added to what is left; `lifetime` never expires):

```bash
node scripts/grant-premium.mjs someone@example.com 30
```

```bash
node scripts/grant-premium.mjs someone@example.com lifetime --remote
```

## Trying the webhook locally

Start the dev server with test values (any fake account number and key):

```bash
SEPAY_BANK_NAME=MBBank SEPAY_ACCOUNT_NO=0000111122 SEPAY_ACCOUNT_NAME="TEST ACCOUNT" SEPAY_WEBHOOK_API_KEY=local-test-key PAYMENT_ORDER_PREFIX=CO npm run dev
```

Sign in, open `/pricing`, press Pay and copy the transfer note (the order code). Then send the
transfer SePay would send:

```bash
curl -X POST http://localhost:3000/api/payments/sepay-webhook -H "Content-Type: application/json" -H "Authorization: Apikey local-test-key" -d '{"id":999001,"gateway":"MBBank","transactionDate":"2026-01-01 10:00:00","accountNumber":"0000111122","code":null,"content":"<ORDER_CODE>","transferType":"in","transferAmount":20000,"referenceCode":"TEST1","description":"<ORDER_CODE>"}'
```

The dialog switches to "Payment received" within 3 seconds. Sending the same request again changes
nothing; sending `"content":"ITV12P34567"` is ignored and stores nothing.

## Code map

| What | Where |
|---|---|
| Plans, limits, extension rules | `lib/billing/plans.ts` |
| Config from env | `lib/billing/config.ts` |
| Order codes and matching | `lib/billing/orderCode.ts` |
| Orders, webhook, grants | `lib/billing/paymentRepository.ts` |
| Monthly counters, line count | `lib/billing/usageRepository.ts`, `lib/billing/lines.ts` |
| Browser events (upgrade dialog, plan refresh) | `lib/billing/premiumEvents.ts` |
| API routes | `app/api/payments/*`, `app/api/usage`, `app/api/auth/me` |
| UI | `components/study/PricingView.tsx`, `CheckoutDialog.tsx`, `PremiumDialog.tsx`, Settings → Billing |
| Tests | `lib/billing/__tests__/*.test.ts` |
