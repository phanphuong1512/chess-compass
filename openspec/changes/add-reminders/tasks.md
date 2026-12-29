## 1. Build
- [x] 1.1 Migration 0012, selection, texts and sending, with tests
- [x] 1.2 Worker entry with the cron trigger; unsubscribe and settings routes
- [x] 1.3 Unfinished checkout notice, `?checkout=`, settings switch
- [x] 1.4 Checked on the Cloudflare build and in the browser at desktop and mobile width

- [x] 1.5 Opt-in only: migration 0013, invitation after a session, tests, browser check

## 2. Release
- [x] 2.1 Apply 0012 remotely, then deploy
- [x] 2.2 Apply 0013 remotely, then deploy the opt-in version; before that no Resend key may be set
- [ ] 2.3 Owner: Resend account, domain records, the two secrets (docs/EMAIL.md); first run checked in the logs

## Notes
- 2026-12-29 claude: stopped at 2.1; next: apply 0012 remotely, then fast-forward main; checked with wrangler dev (cron, unsubscribe, settings switch, notice at 1280 and 390 px); real sending is untested because there is no Resend key. open: none
- 2026-12-29 claude: owner asked to release; 0012 applied remotely and recorded in d1_migrations, main fast-forwarded to b6ebf47, cron 7 12 * * * registered, live routes checked. next: 2.2 (owner: Resend). open: send to everyone by default, or only to people who turn reminders on?
- 2026-12-29 claude: owner chose opt-in only; stopped at 2.2; next: apply 0013 remotely, then fast-forward main. Production still runs the version that is on for everyone, so no Resend key may be set before that. Checked on the Cloudflare build at 1280 and 390 px. open: none
- 2026-12-29 claude: owner asked to release; 0013 applied remotely, main at 14488ca, opt-in version confirmed live, no Resend key set yet. next: 2.3 (owner: Resend). open: none
