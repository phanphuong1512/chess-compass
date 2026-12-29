# Reminder emails

The Worker looks for people to remind every day at 19:07 Vietnam time (`triggers.crons` in `wrangler.jsonc`, code in
`lib/email/reminders.ts`). Until both variables below are set it does nothing.
Only people who turned on "Reminder emails" are written to (`users.email_opt_in_at`).

1. Create an account at https://resend.com (free: 100 emails a day, 3,000 a month).
2. Domains → Add domain → `chesscompass.app`. Add the DNS records it shows to the Cloudflare zone and wait for "Verified".
3. API keys → Create, permission "Sending access", limited to that domain.
4. Set the secrets on production:
   - `npx wrangler secret put RESEND_API_KEY`
   - `npx wrangler secret put EMAIL_FROM`, for example `Chess Compass <nhac@chesscompass.app>`
5. After the next 19:07, Workers Logs shows `reminders sent: N`, and Resend lists each email.

To stop all emails, delete either secret.
