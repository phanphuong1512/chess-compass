## Why

The owner dropped the per-chapter freemium gate: the free plan's 500-line cap already limits how much
of the library a free account can copy (every course has 43–270 lines), so locking chapters 4+ added
friction without a real difference.

## What Changes

- Every chapter of every library course is open on every plan; adding a course copies all of it.
- The lock badges, the "Unlock all chapters" button and the free-plan copy note are removed from the
  course page.
- The pricing table shows opening courses as included in both plans; "every chapter" perks are
  dropped from the Premium highlights, the paid dialog and the Premium banner.
- The free plan's line cap is unchanged and still enforced by the server when moves are saved.

## Impact

- `components/study/LibraryView.tsx`, `lib/chess/library/access.ts` (gate helpers removed) and its test
- `lib/billing/plans.ts`, `components/study/CheckoutDialog.tsx`, `components/study/PremiumBanner.tsx`, `lib/i18n/vi.ts`
