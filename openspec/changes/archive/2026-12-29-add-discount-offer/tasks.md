## 1. Prices

- [x] 1.1 `lib/billing/plans.ts`: new launch prices, `wasAmount`, `OFFER_PERCENT`, `MONTHLY_PRICE` 9k
- [x] 1.2 Plan and payment tests updated to the new amounts

## 2. Offer popup

- [x] 2.1 `lib/billing/offer.ts` rule + tests
- [x] 2.2 `components/study/OfferDialog.tsx`, mounted in the workspace; en + vi copy

## 3. Feedback prompt

- [x] 3.1 `lib/feedback/prompt.ts` rule + tests
- [x] 3.2 `components/study/FeedbackPrompt.tsx`; `LessonSession` reports a finished session;
      `FeedbackMenu` reports a sent message

## 4. Verify

- [x] 4.1 Browser at desktop and mobile width: no offer on first visit, offer on return visit, rests
      after; prompt from the second session, opens the feedback dialog
- [x] 4.2 Owner deploys (prices change for real buyers only after deploy)

## Notes

- 2026-12-20 claude: done except 4.2; next: owner deploy; open: should the 70% cut also apply after the 50 launch slots are used (today the list price 49k returns then)?
- 2026-12-20 claude: deployed with main 53d09af (Worker version c353df48); new prices are live. open: 70% after the launch slots (unchanged question)
- 2026-12-24 claude: owner asked for the same struck-through price in both places; /pricing now strikes the price before the 70% cut (29k for 1 month) like the offer dialog, since 9k is 70% off 29k, not off 49k. Prices charged are unchanged. open: none
- 2026-12-24 claude: owner set 9k a month, 70% off for the first 100 buyers (was 50), the same everywhere. There is now one full price per plan (29k/79k/129k/229k/599k): struck through during the launch and charged after it, instead of 49k/129k/199k/349k/899k; this answers the open question. open: none
