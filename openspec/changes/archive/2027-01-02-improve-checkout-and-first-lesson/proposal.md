## Why
Production totals (2027-01-02, read with the owner's permission) show two leaks. Most people who open the payment code leave without paying, and those who pay do it within two minutes: a phone
cannot scan a code on its own screen, and the dialog did not say what the money buys. People who reviewed once come back about three times as often, yet many build a repertoire and stop there.

## What Changes
- Checkout on a phone: a "Save the QR code" button (share sheet, or download) with one line on how to use it. What Premium includes is listed beside the code on every screen.
- After adding a repertoire, someone who has never learned a line is offered the first lesson with one button, until they close it once.
- Admin: the funnel also shows accounts opened 2 to 16 days ago, and "What to improve" uses those, so problems of an older version of the app do not lead the list.

## Impact
CheckoutDialog, FirstLessonNotice, CornerNotice, StudyWorkspace, `lib/admin/metrics.ts`, `lib/admin/signals.ts`. No schema change. That phones cause the unpaid orders is a guess: devices are not recorded. The clicks on the new button will show it.
