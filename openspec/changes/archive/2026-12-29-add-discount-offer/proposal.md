# Proposal: add-discount-offer

## Why

The owner wants more free users to try Premium and more feedback from people who use the app.
Owner (2026-12-20): cut every plan by a further 70%, anchored on 9.000đ for one month, show the
offer to free users on their next visit, and ask for feedback after a finished exercise.

## What changes

- **Prices**: launch prices become 30% of the old ones, rounded to a whole 1.000đ:
  1 month 29k → 9k, 3 months 79k → 24k, 6 months 129k → 39k, 12 months 229k → 69k,
  lifetime 599k → 179k. The server charges these (`lib/billing/plans.ts`). List prices and the
  50 launch slots stay as they were. Orders already open keep the amount they were created with.
- **Offer popup** (`OfferDialog`): a free account (the `limited` flag) on a return visit (a later
  browser session) sees every plan's old and new price and a link to /pricing. It does not show on
  the first visit, on /pricing, when checkout is closed or when launch slots are gone, and rests
  3 days after it was shown. The price list is fetched only when the popup may show.
- **Feedback prompt** (`FeedbackPrompt`): after a finished Learn / Review session, a small card
  (not a modal) asks for feedback and opens the existing feedback dialog. Not before the second
  finished session, at most once a week, never after three dismissals, and quiet for 60 days after
  feedback was sent.

## Out of scope

- Server-side tracking of who saw the offer (local storage only; no extra D1 writes).
- Prompts after puzzles, endgames or game review: only lesson sessions report completion for now.
