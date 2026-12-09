## Why

The product is newly launched and the owner has no way to see how it is doing: how many
people sign up, how many come back, and whether they actually build and drill repertoires.
All of that is already in D1, but only per user.

## What Changes

- New route `/admin`, a server-rendered dashboard. It is not linked from any button or menu.
- Only a signed-in Google account on an allowlist (`phuongandphan@gmail.com`) can open it.
  Everyone else, signed in or not, gets the normal 404 page, so the route does not reveal
  that it exists. The page is `noindex` and never cached.
- The dashboard reads D1 across all users (admin-only queries in
  `lib/db/adminRepository.ts`) and shows: total and new users, active users (day / 7 days /
  30 days) and stickiness, activation rate, a signup → repertoire → moves → review → return
  funnel, signups / active users / reviews per day for 30 days, weekly retention cohorts,
  repertoire colour split, card state mix, review rating mix, deviations by platform, the
  most active users and the latest signups.
- Pure aggregation lives in `lib/admin/metrics.ts` with unit tests; days and weeks are
  bucketed in Asia/Ho_Chi_Minh time (UTC+7).

Out of scope: page-view analytics, game-sync counts (games live only in IndexedDB),
revenue, exporting data, editing or deleting users from the dashboard, a login-history
table (activity is derived from data that already exists).

## Capabilities

### New Capabilities

- `admin-dashboard`: private owner dashboard at `/admin` with product metrics.

### Modified Capabilities

_None._
