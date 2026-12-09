## Context

Users sign in with Google only; the callback upserts `users (id, email, name, picture,
created_at, last_login)`. Study data (`study_repertoires`, `study_edges`, `study_cards`,
`study_review_logs`, `study_deviations`) is owned by `user_id`. There is no event or
page-view table, and games are stored only in the browser.

## Decisions

### Access: email allowlist checked on the server

`lib/auth/admin.ts` holds `ADMIN_EMAILS = ['phuongandphan@gmail.com']` and
`isAdminUser(user)` (case-insensitive, trimmed). `app/admin/page.tsx` is a Server Component:
it reads the signed session with `getCurrentUser()` and calls `notFound()` unless the user
is an admin. The email comes from the signed session JWT, which only our Google callback
issues. No API route exposes the data, so there is nothing else to protect.

A 404 (not 401/403) is used so the route is indistinguishable from a missing page.

### Cross-user queries are isolated

`lib/db/studyRepository.ts` keeps its rule that every query filters by `user_id`. The
admin's cross-user reads live in a separate `lib/db/adminRepository.ts` that is imported
only by the admin page, after the allowlist check. Rows owned by `__legacy__` (pre-auth
data) are excluded.

### What "active" means

There is no login history, so a user counts as active on a day when any of these happened
that day: sign-up, last sign-in, a review, a move added, a repertoire created or edited, a
deviation recorded. Move and review rows are pre-grouped by user and hour in SQL so large
PGN imports do not return thousands of rows. This undercounts people who only browse; the
page says so next to the figures.

### Time zone

Days and weeks (Monday start) are bucketed in UTC+7, the owner's time zone. Review counts
are grouped by hour in SQL and mapped to local days in JS, which is exact because the
offset is a whole number of hours.

### Rendering

The page is `dynamic = 'force-dynamic'` with `robots: noindex`. It lives outside the
`(workspace)` route group, so the study app shell is not mounted. Charts reuse the shared
`components/study/charts.tsx` primitives with serialisable props only.

## Risks

- The activity union scans 120 days of rows; fine at launch scale. A daily activity table
  can replace it later without changing the page.
- Changing the admin requires a code change (intended: one owner).
