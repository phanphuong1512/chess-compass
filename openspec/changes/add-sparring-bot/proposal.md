## Why

The owner asked for practice games: against a scouted player's "Twin" (their real openings, level and
style, from the scouting sample) and against a bot from the repertoire page. Premium only.

## What Changes

- `lib/chess/twin.ts`: profile from a scouting sample — the player's moves per position (book), centipawn
  losses per phase measured from per-move evaluations (engine-scanned or Lichess analysis), falling back
  to a rating model, and capture/check rates against their opponents (aggression). Move choice: book
  move weighted by games; otherwise Stockfish MultiPV 6 at depth 10, the candidate closest to a loss
  sampled from the player's own losses, with captures and checks pulled by aggression.
- `SparringDialog`: board, status with where each bot move came from, move list, take back, resign,
  new game. In repertoire mode a user move outside the repertoire is flagged with the prepared move.
- Scout: "Play against X's Twin" banner (play as White or Black). Repertoire page: "Play against the bot"
  with a level select (800–2400). Both are locked for accounts with free-plan limits.
- Getting started: six steps (first lines, account, games, mistakes, scouting, first review).
- Library: imported courses are ticked; the course page shows "In your repertoires".

## Impact

New: `lib/chess/twin.ts` (+ test), `SparringDialog.tsx`, `TwinBanner.tsx`; `engineCandidates` in
`lib/chess/stockfish.ts`. Changed: ScoutView, RepertoireDetail, RepertoireDashboard, LibraryView,
RepertoireCard, CheckoutDialog.
