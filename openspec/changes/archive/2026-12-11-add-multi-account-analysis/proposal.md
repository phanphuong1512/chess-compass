## Why

One player often has several accounts: Chess.com and Lichess, sometimes two Chess.com accounts.
Every screen that took a username took one, so a review or a scout report rested on a fraction
of the player's games. Pooling the accounts gives a larger sample and steadier statistics.

## What Changes

- New `lib/chess/playerAccounts.ts`: `PlayerAccount`, list rules (valid name, no duplicate, at
  most 5), `fetchAndIndexAccounts` (all accounts in parallel; one that fails is reported and left
  out, only all failing is an error) and `mergeOpponentSamples` (games pooled newest first, a game
  seen twice counted once, positions re-indexed). `IndexedOpponentSample.accounts` lists the
  accounts of a pooled sample.
- New shared `AccountListInput`: platform toggle with the Chess.com / Lichess marks, username
  field with an Add button, and removable chips. Typing one name and pressing Enter still works.
- Used by Mistake review (list remembered), Scout a player, and Build a repertoire from games
  (replaces the one-Chess.com + one-Lichess fields; old saved names are read once).
- Scout report and the builder's opponent panel show every account's mark and refresh all
  accounts of a pooled sample.
- Games: the add-account row uses the platform marks instead of a text select (Games already
  kept several accounts).

## Impact

- No storage schema, API or dependency change. Settings stay in localStorage.
- Statistics already uses the linked Games accounts; onboarding keeps one field per platform.
