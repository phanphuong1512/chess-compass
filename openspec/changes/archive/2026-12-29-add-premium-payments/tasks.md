## 1. Server

- [x] 1.1 Migration 0004 (users plan columns, payment_orders, payment_unmatched, usage_events)
- [x] 1.2 Plans and limits in lib/billing/plans.ts; GET /api/payments/plans
- [x] 1.3 Config from env, refusing to run with missing values or an ITV-overlapping prefix
- [x] 1.4 POST /api/payments/orders and GET /api/payments/orders/{code}
- [x] 1.5 SePay webhook (auth, ignore rules, idempotency, underpaid, late, lifetime)
- [x] 1.6 /api/auth/me returns plan, premiumExpiresAt, isPremium
- [x] 1.7 Line cap in POST /api/study/moves; POST/GET /api/usage for scout and game review
- [x] 1.8 Tests for all of the above (lib/billing/__tests__)

## 2. UI

- [x] 2.1 /pricing page from the server's plans; checkout dialog with polling
- [x] 2.2 Settings → Billing with plan and usage; Premium in the account menu
- [x] 2.3 Upgrade dialog on PREMIUM_REQUIRED; limits wired into scout, game review, linked accounts
- [x] 2.4 Sign-in returns to the page it started from
- [x] 2.5 Checked at 1366 and 390 px

## 3. Owner (human)

- [x] 3.1 Create the SePay webhook and set the production secrets (docs/PAYMENTS.md)
- [x] 3.2 Apply 0004 remotely, deploy, and make one real test purchase

## Notes

- 2026-12-11 claude: code done and checked end to end on local D1 (order → webhook → Premium,
  ITV ignored, wrong key 401). Next: owner tasks 3.1–3.2, then archive; open: none
- 2026-12-11 claude: owner asked for the line cap and a plans button in the sidebar (SidebarPlan: lines used / cap, Go Premium or Premium card), and for "Continue as …" sign-in for the last account on the device (lib/auth/lastAccount.ts, login_hint). open: none
- 2026-12-11 claude: owner found limits active while checkout is closed: free-plan limits now bind only once payments are configured (limitsApplyTo; /api/auth/me `limited`), and never when migration 0004 is missing. /pricing redesigned after the ChessAtlas and MockITV references (plan picker beside "what you get", detailed comparison, accordion FAQ); per-month price rounded to 100 VND. open: none
- 2026-12-12 claude: reviewed antigravity's HMAC patch against SePay's docs (sepay-webhooks/xac-thuc: `sha256=` hex over `{timestamp}.{raw_body}`, ±300 s); it matches. Tightened: a signature without X-SePay-Timestamp is now refused. open: none
- 2026-12-12 claude: owner asked for the MockITV tier-card layout on /pricing: three cards (Free with included/excluded features, Premium with a 1/6/12-month switch and struck-through price, Lifetime), comparison and FAQ kept. open: none
- 2026-12-12 claude: owner asked for separate 1/6/12-month cards (no switch), smaller pricing content, and market list prices struck through with the current prices for the first 50 buyers: five cards; list prices from Chessbook Pro (199k/999k/1.999k/4.990k); LAUNCH_SLOTS=50 counted as distinct paid users, enforced in createOrder; /api/payments/plans returns `launch`. open: owner may want different list prices
- 2026-12-12 claude: owner set the 1-month plan to 19k (list 59k); 6/12-month bundles still priced from the 20k reference, so their gift months are unchanged; savingPercent is 0 for a 1-month plan. open: 6m/12m/lifetime list prices (999k/1.999k/4.990k) now look high next to a 59k month
- 2026-12-12 claude: owner asked for plans as small rows on the left half and the Free vs Premium comparison on the right half of /pricing; per-plan feature lists dropped (the table holds them). open: none
- 2026-12-12 claude: owner accepted the suggested prices: launch 29k/129k/229k/599k, list 49k/199k/349k/899k (lifetime ≈ 2.5 years of the yearly plan); MONTHLY_PRICE 29k; freeMonths rounds the paid months up so a gift month is never overstated. open: none
- 2026-12-12 claude: owner asked to move the plan picker to the right of /pricing as radio-style cards (chosen card lights up, no tick) with one pay button for the chosen plan; Free vs Premium table on the left. open: none
- 2026-12-20 claude: owner changed the line cap to a learning cap (change unify-free-learning-cap): import is never capped, 200 lines may be learned on the free plan; the Free-plan limits requirement above now says so (was 500 stored lines, refused by the API). open: none
- 2026-12-20 claude: owner cut every launch price by a further 70% (1 month 9k; 24k/39k/69k/179k); list prices unchanged; see change add-discount-offer. open: none
- 2026-12-24 claude: owner set 9k a month, 70% off for the first 100 buyers (was 50), the same everywhere. There is now one full price per plan (29k/79k/129k/229k/599k): struck through during the launch and charged after it, instead of 49k/129k/199k/349k/899k; see add-discount-offer. open: none
- 2026-12-29 claude: 3.1 and 3.2 confirmed from production: 0004 is applied and 8 orders were paid in full through the SePay webhook. open: none
