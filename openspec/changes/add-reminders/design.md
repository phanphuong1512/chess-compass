## Decisions
- **Resend over Cloudflare Email Sending.** On the Workers Free plan Cloudflare only sends to verified addresses. Resend's
  free plan allows 100 emails a day and 3,000 a month, and one batch request sends up to 100, which fits the 10 ms CPU cap.
  Addresses and names of the people written to are shared with Resend; that starts only when the owner sets the key.
- **Custom Worker entry.** OpenNext's worker has no `scheduled` handler. `worker.mjs` passes `fetch` through unchanged.
- **Logged before sending.** A crash can lose a reminder but never send it twice. A refused batch is removed from the log.
- **Unsubscribe asks first on GET**, because mail scanners open links; the mail app's one-click button uses POST.
- **The in-app notice uses localStorage**, not a request on every load. It does not follow the user to another device; the
  email does.
