## 1. Presence

- [x] 1.1 Migration 0006: `users.last_seen_at`, `user_visit_days`; applied locally
- [x] 1.2 `POST /api/presence` through `withStudyUser`; heartbeat hook in the workspace (visible tab, once a minute)
- [x] 1.3 Pure rules (`secondsToAdd`, `usageLevel`, `planStatus`) with tests; account deletion clears visit rows

## 2. Dashboard

- [x] 2.1 Customer metrics (plans, revenue, MRR, online, visitors, regulars) with tests; graceful when 0006 is missing
- [x] 2.2 Sidebar layout with Overview, Customers, Revenue, Engagement, Feedback; live online badge; overview auto-refresh
- [x] 2.3 Customers table: plan, paid, last seen, days (14d), minutes (30d), usage, plan filter
- [x] 2.4 `npm run check`; every tab checked in the browser at 1440 px and the overview at 390 px

## Notes

- 2026-12-12 claude: done; open: apply `0006_user_presence.sql` remotely before the next deploy (owner, or an agent when asked)
