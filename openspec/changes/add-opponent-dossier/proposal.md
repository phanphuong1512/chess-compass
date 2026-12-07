## Why

Before a match the user wants to know everything exploitable about one opponent: the
openings they score badly in, where they leave theory or blunder in the opening, the pawn
structures they handle badly or well (e.g. weak in Carlsbad, strong with an isolani), how
they behave under time pressure, after a loss, in endgames, and which traps they fall for.
The existing Opponent Scout only shows a move tree, a W/D/L profile and a game list.

The feature is modelled on chessstalker.com (reverse-engineered from its shipped bundles,
see design.md). Chess Compass is non-profit: **every section is free, nothing is
blurred, locked or gated behind a plan.**

## What Changes

- New pure analysis module `lib/chess/dossier/` that turns an opponent's indexed games into
  a dossier: opening exploit/avoid lists, repeated opening errors, theory-exit points,
  pawn-structure performance (with/against), psychology (tilt, streaks, resignation, flag
  rate, session fatigue, time of day, rating gap), clock usage and time trouble, engine-based
  mistakes by phase, conversion/comeback, endgame types, traps and early collapses,
  nemesis/prey, head-to-head, a predictability score, target lines and a prioritised
  "game plan" of concrete advice.
- Opponent sample keeps more per-game data: termination, clock times, start time, per-ply
  evaluations, both ratings, accuracy.
- Lichess import requests `clocks=true`, filters by speed server-side and keeps the game
  `status`; Chess.com import keeps `end_time` (via PGN headers) and termination text.
  `ImportedGame` gains optional `termination` (additive, optional field in `types/chess.ts`).
- Opponent sample size is selectable (Lichess 100/300/1000 games, Chess.com 3/6/12 months).
- Optional engine scan: evaluates the opponent's moves in recent games without evaluations
  (Chess.com) with the existing cloud-eval + Stockfish pipeline, so mistake sections also
  work for Chess.com.
- UI: a new "Dossier" tab in the Opponent Scout panel with the game plan, and a full-screen
  dossier view with all sections. Target lines can be added to the current repertoire.

Out of scope: storing dossiers on the server, comparing two opponents, Twin Bot, sharing.

## Capabilities

### New Capabilities

- `opponent-dossier`: exploit report built from one opponent's public games.

### Modified Capabilities

_None._ (Game import gains optional fields; existing deviation-detection behaviour is unchanged.)

## Impact

- New: `lib/chess/dossier/*`, `components/study/OpponentDossier*.tsx`, tests.
- Changed: `lib/chess/opponentScout.ts`, `lib/api/lichess.ts`, `lib/api/chesscom.ts`,
  `components/study/OpponentScoutPanel.tsx`, `types/chess.ts` (hot file: one optional field).
- No D1 or Dexie schema change, no new dependency. Data stays in the browser; nothing about the
  scouted player is stored on the server.
