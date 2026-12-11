## Why
The owner asked to pick which accounts a report uses, or all of them, instead of deleting an
account and typing it again later.

## What Changes
- The Accounts popover (Scout, Mistake review, opponent panel) gets a tick box per account and
  per PGN file, plus an "All accounts" box (ticked, unticked or mixed) with an "n of total" count.
- Analyse again uses only the ticked sources. Unticked accounts stay listed for the rest of the
  browser tab session (sessionStorage, one list per place); the bin still removes an account.
- `addAccounts` helper in lib/chess/playerAccounts.ts with a test.
