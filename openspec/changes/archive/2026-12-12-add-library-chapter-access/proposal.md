## Why

The owner asked for a Library laid out like course sites: rows by side and first move, a page per
course with its chapters, and a free/Premium split per chapter (for example Caro-Kann: Advance open,
Exchange locked). Imported courses should look like course cards in My Repertoire, which the user
can reorder by dragging. Free accounts need one place that says what Premium adds.

## What Changes

- Library list: rows "Most popular", "White · 1.e4", "White · 1.d4 and others", "Black · against 1.e4",
  "Black · against 1.d4 and others"; board thumbnails; search shows a flat grid.
- Course page (`/library?course=<id>`): breadcrumb, board, side, description, chapters/variations/master
  games, Add button, tabs About / Chapters / Feedback (sends through `/api/feedback`).
- Chapter access: the first 3 chapters of each course are free. Accounts with free-plan limits copy only
  those chapters; the rest show a lock and link to /pricing. Premium (or no limits) copies everything.
- My Repertoire cards: board thumbnail of the repertoire's trunk, learned/total, chapters, missed,
  "N to learn", progress ring, a menu (open, import, export PGN) and a 6-dot grip to reorder by drag
  or arrow keys. The order is kept per user in localStorage.
- "Unlock unlimited training" banner under the repertoires for free-plan accounts.
- Pricing: plans take 4/10 of the width and the comparison 6/10; the comparison's library row reads
  "First 3 chapters" / "Every chapter"; the current plan's row is marked; every price is 1k lower
  (18k, 99k, 199k, 299k); the paid state of the checkout dialog shows a receipt.

## Impact

- New: `lib/chess/library/access.ts`, `lib/chess/repertoireOrder.ts` (with tests),
  `components/study/RepertoireCard.tsx`, `components/study/PremiumBanner.tsx`.
- Changed: `LibraryView.tsx`, `RepertoireDashboard.tsx`, `PricingView.tsx`, `CheckoutDialog.tsx`,
  `lib/billing/plans.ts`, `lib/i18n/vi.ts`.
- The chapter gate is client-side, like the rest of the Library (course PGNs are static files).
