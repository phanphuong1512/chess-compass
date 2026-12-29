## Context

`/admin` is a server-rendered page gated by `isAdminUser()`; its cross-user reads live in
`lib/db/adminRepository.ts`. User-scoped writes go through `withStudyUser()`.

## Decisions

- **One table, no edits by users.** Users can only create messages; they cannot list or delete
  them. Keeps the API surface to a single POST.
- **Validation in `lib/feedback/validate.ts`** (pure, tested): category must be one of three
  values, text is trimmed and 1–2000 characters, page is an optional same-origin path up to 200
  characters (anything else is dropped, not rejected).
- **Rate limit in the repository**: count the user's rows in the last 10 minutes before insert;
  6th message returns 429. Simple and good enough for a small app; no KV needed.
- **Admin triage via `resolved_at`** (nullable integer) instead of a status enum: open/resolved
  is all the owner asked for, and a timestamp also records when.
- **Admin write route** `PATCH /api/admin/feedback` checks `isAdminUser()` and answers 404 to
  everyone else, matching how `/admin` hides itself.
- The admin page loads feedback separately from metrics so a missing `0003` migration shows a
  clear message in the Feedback section without breaking the rest of the dashboard.

## Out of scope

Replies to users, screenshots/attachments, email notifications, anonymous (signed-out) feedback.
