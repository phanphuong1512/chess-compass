## Why

With about 15 users the owner could not tell from `/admin` which plan each user is on, who uses the
app regularly, or how many people have it open right now: activity was only recorded when a user
wrote data (moves, reviews), so browsing left no trace.

## What Changes

- **Presence heartbeat**: while a signed-in user has the app open in a visible tab, the client posts
  `/api/presence` once a minute. The server stores `users.last_seen_at` and one `user_visit_days` row
  per user per local day (UTC+7) with the seconds the tab was open (gaps over 2.5 min are not
  counted). No page address or content is stored. New migration `0006_user_presence.sql`.
- **SaaS-style layout**: left sidebar with pages Overview, Customers, Revenue, Engagement, Feedback
  (`/admin?tab=…`), a top bar with a live "N online" badge, and the overview refreshing every minute.
- **Overview**: online now, visitors today and 7 days, regular users (open on 4+ of the last 14 days),
  paying now, revenue 30 days, estimated MRR and conversion; visitors per day; who is online; most
  engaged users; users by plan.
- **Customers**: the user table adds plan (Premium with end date, Lifetime, Expired, Free), amount
  paid, last seen (or "online now"), days open in 14 days, minutes in 30 days and usage level, with a
  plan filter.
- **Revenue**: all-time and 30-day revenue, paid orders, estimated MRR, revenue per day and per plan,
  and the discount-code panel.
- **Engagement**: the existing product metrics, trends, funnel, retention and study figures. Daily
  active users now also count days with the app open.
- Account deletion also removes the user's visit rows.

## Impact

- `migrations/0006_user_presence.sql` (additive: one column, one table). Must be applied remotely
  before deploy; until then the dashboard shows a notice and the heartbeat fails silently.
- `app/api/presence/route.ts`, `lib/db/presenceRepository.ts`, `components/study/usePresenceHeartbeat.ts`
- `lib/admin/presence.ts`, `lib/admin/customers.ts`, `lib/admin/tabs.ts` (with tests), `lib/db/adminRepository.ts`
- `app/admin/page.tsx`, `components/admin/*`, `components/study/charts.tsx` (`valueFormat`), `lib/i18n/vi.ts`
