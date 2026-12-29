## Why
The owner asked for a discount-code field at checkout, with percent-off codes the admin creates in the admin page.

## What Changes
- New D1 table `promo_codes` (code, percent 1–95, optional max paid uses, optional last day, active, note) and two nullable
  columns on `payment_orders` (`promo_code`, `list_amount`): migration `0005_promo_codes.sql`, additive only.
- `POST /api/payments/orders` takes an optional `promoCode`; the server resolves it and prices the order (rounded to 1,000 VND,
  never below 2,000 VND). Any amount from the client is still ignored. A different code (or none) for an open order of the same
  plan expires the old order so its QR cannot be paid at the old price.
- `POST /api/payments/promo` quotes a code without creating an order.
- Admin page: Discount codes section (create, switch off/on, paid uses). `/api/admin/promo-codes` answers 404 to non-admins.
- Checkout dialog: "Have a discount code?" field, struck list price in the header, "Remove code".

## Impact
`migrations/0005_promo_codes.sql` (hot file), `lib/billing/promoCodes.ts`, `lib/billing/paymentRepository.ts` (+ tests),
`app/api/payments/orders`, `app/api/payments/promo`, `app/api/admin/promo-codes`, `components/study/CheckoutDialog.tsx`,
`components/admin/PromoCodesPanel.tsx`, `components/admin/AdminDashboard.tsx`, `lib/i18n/vi.ts`.
Before deploy a human applies 0005 remotely; without it checkout still works and every code is "not found".
