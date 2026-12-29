## Why

The owner has no way to hear from users inside the app. Bugs and ideas reach them only by chance.
Signed-in users should be able to send a short message from anywhere in the app, and the owner
should read every message on the private `/admin` dashboard.

## What Changes

- New D1 table `feedback` (migration `0003_feedback.sql`, additive): one row per message with
  user, category (`bug` | `idea` | `other`), text, the page it was sent from, time, and a
  `resolved_at` mark.
- `POST /api/feedback` (through `withStudyUser`): validates the body on the server, stores the
  message for the signed-in user, and refuses more than 5 messages per user in 10 minutes.
- Feedback button in the sidebar footer (next to Settings): a small dialog with a category
  switch, a text box (up to 2000 characters) and Send.
- `/admin` gets a **Feedback** section: every message, newest first, with the sender's name and
  email, category, page and time; filters Open / Resolved / All and by category; the owner can
  mark a message resolved or reopen it (`PATCH /api/admin/feedback`, admin-only, 404 otherwise).
- Vietnamese strings for all new copy.

## Capabilities

### New Capabilities

- `user-feedback`: signed-in users send feedback messages that are stored in D1.

### Modified Capabilities

- `admin-dashboard`: the owner reads and triages feedback on `/admin`.

## Impact

- `migrations/0003_feedback.sql` (hot file: new file only, nothing edited). Must be applied with
  `wrangler d1 migrations apply chess-compass-db --remote` by a human before deploy.
- `lib/feedback/`, `lib/db/feedbackRepository.ts`, `app/api/feedback/`, `app/api/admin/feedback/`,
  `components/study/FeedbackMenu.tsx`, `components/admin/FeedbackInbox.tsx`, `app/admin/page.tsx`,
  `components/admin/AdminDashboard.tsx`, `components/study/StudySidebar.tsx`, `lib/i18n/vi.ts`.
- No new dependency.
