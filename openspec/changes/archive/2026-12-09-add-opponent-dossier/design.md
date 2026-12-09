## Context

Reference product: chessstalker.com. Its Vite bundles were downloaded and analysed with the
reverse-engineer-anything (REA) CLI (`analyze-javascript-application`, evidence
`ev_60992032…5e92c`) plus manual reading of the chunks.

**Observed** (client code / locale strings):
- Games: `lichess.org/api/games/user/{u}?moves&opening&clocks&evals&max&since&until&perfType&rated`
  (NDJSON); Chess.com through monthly archives.
- Sections: repertoire (exploit = their worst lines per colour, avoid = their best, minimum-games
  threshold, low-sample flag), pawn structures (structure, family, W/D/L, "how they get here",
  "most played here", colours reversed), mistakes by phase, critical moment, clutch factor,
  time management, terminations, endgames, traps fallen for, nemesis/prey (>= 3 games),
  head-to-head, Stalker score (predictability 0-100 from four signals).
- "How to beat them" rules: weakest opening per colour; fallen traps >= 2; max loss streak > 6;
  flag rate > 15 %; average resign move 1-34 with resignation rate > 30 %; tilt score > 50;
  sorted by priority, top 4 shown.

**Not observable**: pawn structures, psychology and traps are computed on their server
(`POST /structures`, `analysis.psychology`). All formulas below are therefore our own design.

## Goals / Non-Goals

Goals: every insight computable in the browser from public games; deterministic, testable
pure functions; honest about sample size; nothing gated.
Non-goals: server-side storage of scouted players, ML models.

## Decisions

1. **Pure module `lib/chess/dossier/`** (`types.ts`, `gameFacts.ts`, `pawnStructure.ts`,
   `sections.ts`, `gamePlan.ts`, `index.ts`). Input is `OpponentGameSummary[]`; output a plain
   `OpponentDossier` object. The UI only renders.
2. **Per-game facts first.** Each game is reduced once to facts (result, termination, phases,
   structure, endgame type, clocks, evals from the opponent's point of view) and every section
   aggregates facts. Keeps each section cheap and testable.
3. **Score** = (W + ½D) / N from the opponent's side. A line/opening/structure is reported
   only with N >= `minGames` (default 3) and flagged `lowSample` when N < 6.
4. **Pawn structures**: rule-based classifier on pawn placement only, evaluated relative to
   each side (board mirrored for Black) so every structure has an *owner*. Families: IQP,
   hanging pawns, Carlsbad, Maroczy bind, Hedgehog, Stonewall, advance chain (French/Caro),
   King's Indian chain, Benoni, big centre (Grünfeld), Sicilian (Scheveningen / Najdorf /
   Dragon), closed e4-e5 centre, open centre, symmetrical. A game's structure is the first
   one held for 4 consecutive plies between ply 12 and 60. The opponent's role is "with"
   (they own it) or "against".
5. **Phases**: opening until ply 24 unless an endgame starts earlier; endgame when non-pawn
   material (N/B 3, R 5, Q 9) of both sides together is <= 26.
6. **Evaluations**: from Lichess analysis (`analysis[]`) when present, otherwise from the
   optional engine scan. Mistake = loss of >= 15 % win probability for the mover
   (inaccuracy 10 %, blunder 30 %), using the existing `centipawnsToWinProb`.
7. **Psychology formulas** (own):
   - tilt: score in the next game after a loss started within 2 h, compared with overall
     score; `tiltScore = clamp(0, 100, 50 + 2 × (overall − postLoss) in points)` with >= 5
     samples, else null.
   - session fatigue: sessions are games with gaps < 45 min; score in games 1-3 vs 4+.
   - flag rate: losses on time / all losses; also "lost on time while not worse".
   - resignation: share of losses by resignation, average resign move.
   - rating gap: score vs >= 100 higher / lower rated opponents.
8. **Predictability** (0-100) = mean of four signals: top first move share as White, top reply
   share to the user's most likely first move as Black, mean top-move share at their
   decision points in the first 10 plies (weighted by visits), and 1 − normalised opening
   entropy.
9. **Target lines**: walk their position tree from the start for each colour; at their
   turn follow the most frequent move, at our turn pick the move (from their opponents) that
   scored best against them with >= `minGames`. Up to 3 lines per colour.
10. **Game plan**: each section emits candidate advice with a priority 1-100 and evidence;
    sorted, top 8 shown. Includes the observed chessstalker thresholds plus our own rules.
11. **Engine scan** reuses `evaluateBatchWithStockfish` (cloud eval first) on the
    opponent's positions in the first 60 plies of up to 20 recent games lacking evaluations.

## Risks / Trade-offs

- Small samples mislead → minimum-games threshold, low-sample flag, sample size shown everywhere.
- Rule-based structure classifier misses hybrids → "Other" bucket; rules unit-tested.
- Big Lichess samples take time (about 20 games/s unauthenticated) → sample size is chosen
  by the user; the default stays modest.
- Data about a third party: only public game data, kept in browser memory/localStorage of
  the scouting user, never on our server.
