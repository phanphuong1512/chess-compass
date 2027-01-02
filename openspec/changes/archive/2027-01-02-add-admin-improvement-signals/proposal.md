## Why
The admin dashboard reports what happened (signups, activity, revenue) and not what to improve. No call to action, page or error is measured, so the team waits for
people to send feedback (asked for on 2027-01-02).

## What Changes
- Count, per day: pages opened and left within 10 seconds, calls to action seen and clicked, free limits reached, and page errors. Fixed names only; no content, no address, no visitor id for signed-out people.
- New admin page "What to improve": problems ranked by the people affected, each with its figures and a next step, from the new counts and from data that already exists (funnel, unpaid orders, first-week return, regulars who stopped).
- Tables of calls to action (seen, clicked, rate, change against the 14 days before) and pages.

## Capabilities
### New Capabilities
- `product-usage`: what is counted and what is never stored
### Modified Capabilities
- `admin-dashboard`: the improvement page

## Impact
Migration 0015 (additive), `/api/events`, `UsageTracker`, `data-cta` marks on existing buttons, `lib/admin/signals.ts`, admin tab.
