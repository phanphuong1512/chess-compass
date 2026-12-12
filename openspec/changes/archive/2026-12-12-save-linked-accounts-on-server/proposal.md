## Why

The owner asked that the chess accounts in Settings → Connections stay saved: today they live only in
the browser, so signing out, another browser or another device means typing them again. New users
should also be asked for their account once, at first sign-in, and those accounts should feed
Mistake review and Statistics straight away.

## What Changes

- Migration `0008_linked_accounts.sql`: table `linked_accounts` (per user, ordered, unique per
  platform and lower-case name) and `users.onboarded_at` (existing users are marked onboarded).
- `GET/PUT /api/account/linked-accounts`: read or replace the list; `{ onboarded: true }` records
  that onboarding was finished or skipped. Same validation as Settings (max 10, valid names).
- The browser list (`cc_connected_accounts`) becomes a cache: loaded from the server at sign-in
  (accounts added on the device by the same user or as a guest are merged up), written to the server
  on every change, and cleared on sign-out.
- Onboarding is shown once to a signed-in user on their first sign-in, on any device. Usernames typed
  there are saved as linked accounts. Skip records onboarding as done.
- Statistics with no linked account shows a "Connect your chess account" card; an account added there
  is saved in Settings and the games load at once. Accounts that load in Mistake review are saved in
  Settings too (within the plan's account limit).
- Account deletion also deletes the user's linked accounts.

## Impact

- A human applies `0008_linked_accounts.sql` remotely before deploy.
- Free-plan limit on linked accounts stays a browser check, as before.
