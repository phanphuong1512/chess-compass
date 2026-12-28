## 1. Backend
- [x] 1.1 Migration 0011 (additive)
- [x] 1.2 Invite codes, first-purchase discount, referrer gift, feedback gift, with tests
- [x] 1.3 `GET /api/rewards`; gift in `POST /api/feedback`

## 2. UI
- [x] 2.1 Invite card (settings, pricing), menu entry, link capture, checkout auto-apply
- [x] 2.2 Feedback gift texts, invite after payment, renewal notice, Vietnamese
- [x] 2.3 Checked in the browser at desktop and mobile width

## 3. Release
- [x] 3.1 0011 applied to production before the code

## Notes
- 2026-12-28 claude: stopped at 3.1; next: apply 0011 remotely, then fast-forward main; checked in the browser on local D1 with a test payment config (link, checkout, webhook, gifts, notice) at 1440 and 390 px. open: is a gift for any 10-character feedback fine, or should the owner approve each one? Default: automatic, once per account.
- 2026-12-28 claude: user asked to release; 0011 applied remotely through the Cloudflare API and recorded in d1_migrations, then main fast-forwarded. next: archive after the deploy is confirmed; open: the 10-character feedback question above
