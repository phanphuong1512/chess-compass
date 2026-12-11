## Why

The owner asked for two things:
- Lichess broadcasts (official over-the-board events) as a source of games, next to PGN files.
- An account form that stays still. Switching between the Chess.com, Lichess and PGN tiles changed the height of the panel under them, so the filters and the submit button jumped. The whole form must also fit one screen without scrolling.

## What Changes

- **Broadcast tile** in Scout and Mistake review:
  - The user pastes a `lichess.org/broadcast/…` link to a tournament or a round.
  - Every round of the tournament is downloaded as PGN through the Lichess API; a round link is resolved to its tournament first.
  - The user then picks the player, as with a PGN file.
- **Fixed panel height**: the panel under the tiles always has the same height.
  - Errors replace the field's small label instead of adding a line.
  - Added accounts share a row with "Add another account".
  - The PGN and broadcast panels have the same two rows as the account panel.
- **Lower tiles**: four tiles in one row.
- **Report header**: a report built only from a file or a broadcast no longer shows a period it does not use.

## Impact

`AccountListInput`, `PgnSourcePanel`, `ScoutReport`; new `lib/api/lichessBroadcast.ts` (tested). Calls `lichess.org/api/broadcast/…` from the browser; no server change.
