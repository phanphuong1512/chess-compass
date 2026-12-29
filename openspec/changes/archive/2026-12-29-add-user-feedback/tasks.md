## 1. Storage and domain

- [x] 1.1 `migrations/0003_feedback.sql`
- [x] 1.2 `lib/feedback/validate.ts` + tests
- [x] 1.3 `lib/db/feedbackRepository.ts` (insert with rate limit, admin list, set resolved) + tests

## 2. API

- [x] 2.1 `POST /api/feedback`
- [x] 2.2 `PATCH /api/admin/feedback` (admin only)

## 3. UI

- [x] 3.1 Feedback dialog in the sidebar footer
- [x] 3.2 Feedback section on `/admin` with filters and resolve/reopen
- [x] 3.3 Vietnamese strings

## 4. Verify

- [x] 4.1 `npm run check` passes; checked in the browser at desktop and mobile width

## Notes
- 2026-12-11 claude: all tasks done; API checked end to end on local D1 (401/400/201/429, admin PATCH 404 for non-owner), UI checked at 1400 and 390 px. Next: a human applies 0003_feedback.sql remotely before deploy, then archive; open: none
- 2026-12-11 claude: owner asked for the ChessAtlas-style feedback dialog: button moved from the sidebar to a round floating button (bottom-right), message minimum raised to 10 characters with a live counter; delta updated. open: none
