## Decisions
- **First-party counts in D1**, no analytics vendor: no new script, cookie or third party, and the figures join with plans and orders.
- **Once per tab session.** Each event counts at most once per tab session, so a rate reads as "of the sessions that saw it", and a session costs one request.
- **Names come from a fixed list** (`lib/usage/events.ts`) checked on the server, so neither addresses nor text can be stored.
- **Signed-out people are only a total** (`user_id = ''`). Distinct people are known for accounts only.
- **Rules, not a model.** Each signal is a plain rule with a minimum sample; below it nothing is claimed.
## Risks
- The endpoint is open to signed-out visitors, so a script can inflate the signed-out totals. Same-origin check and a cap per request limit it; the table shows signed-in and signed-out separately.
