## Why

Owner request (2026-12-24): check every feature on desktop and phone for faulty logic or UI, down to each click.

## What Changes

- Your games: a sync merges into the stored games instead of replacing them, reports accounts that failed, and shows
  the real sync time. A new account is checked before it is saved, and the list is saved on the server like in Settings.
- PGN import on that page keeps the games, uses the chosen side and reports a bad PGN in the dialog.
- Phone: the repertoire graph is shown (its detail panel took the whole width) and can be dragged by touch; the accounts
  menus stay on screen; Scout periods fit; the bottom bar no longer marks Mistakes on other pages.
- The round feedback button is gone on phones and in the board and graph editors, where it covered controls; feedback
  stays in the account menu.
- Dialogs close with Escape and scroll from their top on short screens.
- The streak card asks an API that exists; leftover English labels are translated; explorer columns are balanced.

## Impact

components/study/*, lib/chess/personalStats.ts, types/chess.ts (optional `userSide`); spec deviation-detection.
No schema change.
