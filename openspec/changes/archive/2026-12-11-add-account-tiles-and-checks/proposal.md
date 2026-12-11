## Why

The owner asked for the account picker laid out as platform tiles with a username card and
"Add another account", and for a name to be checked against the platform before it is trusted.
On Games, the account list could not filter to one account, and a name used on both platforms
could not be told apart.

## What Changes

- `AccountListInput` becomes: two platform tiles (mark, name, the accounts entered, `+N` when
  several), the selected platform's added accounts as chips, a username card, and "Add another
  account". Project styling is kept.
- A name is checked when it is committed (Enter, leaving the field, switching platform): the tile
  and the field show a spinner the size of the tick, then a tick when the account exists, or an
  alert and a message when it does not. Accounts known not to exist are left out of the load.
  The first Enter checks; Enter on a checked name submits. New `lib/api/accountExists.ts`.
- Scout: the report header gets "Scout another player" instead of the inline form.
- Fix: the saved account list was overwritten with an empty list before it loaded when effects
  ran twice (React dev mode).
- Games: the account popover is wider; clicking an account shows only its games (tick on the
  chosen row, name and mark in the Accounts button); the filter matches platform and name.

## Impact

UI only, plus one public profile request per entered account. No storage or API change.
