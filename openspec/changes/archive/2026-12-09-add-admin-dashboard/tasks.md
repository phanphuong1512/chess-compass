## 1. Access

- [x] 1.1 `lib/auth/admin.ts` with `ADMIN_EMAILS` and `isAdminUser()` (with tests)

## 2. Data

- [x] 2.1 `lib/admin/metrics.ts`: day/week bucketing in UTC+7, KPIs, funnel, retention, daily series (with tests)
- [x] 2.2 `lib/db/adminRepository.ts`: cross-user reads excluding `__legacy__` (tested against migrations with node:sqlite)

## 3. Page

- [x] 3.1 `app/admin/page.tsx`: Server Component, `notFound()` unless admin, `force-dynamic`, `noindex`
- [x] 3.2 `components/admin/AdminDashboard.tsx`: Scoresheet layout with KPIs, charts, funnel, cohorts, user tables
- [x] 3.3 No link to `/admin` anywhere in the app

## 4. Verify

- [x] 4.1 `npm run check` and `npm run build:next` pass
