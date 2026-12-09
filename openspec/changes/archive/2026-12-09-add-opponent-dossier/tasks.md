## 1. Data

- [x] 1.1 Keep termination, clocks, start time, evals, ratings and accuracy in `OpponentGameSummary`
- [x] 1.2 Lichess import: `clocks=true`, speed filter, `status` → `termination`; sample size option
- [x] 1.3 Chess.com import: termination text; months option

## 2. Analysis (`lib/chess/dossier/`)

- [x] 2.1 Pawn-structure classifier + tests
- [x] 2.2 Per-game facts (phases, terminations, clocks, evals, endgame type, structure) + tests
- [x] 2.3 Sections: openings, opening errors, structures, psychology, time, mistakes, endgames,
      traps, rivals, predictability, target lines + tests
- [x] 2.4 Game plan rules + tests
- [x] 2.5 Engine-scan helper that turns position evals into per-ply evals + test

## 3. UI

- [x] 3.1 "Dossier" tab in Opponent Scout with game plan summary
- [x] 3.2 Full dossier view with every section; add target line to repertoire
- [x] 3.3 Check desktop and mobile widths
- [x] 3.4 Sidebar "Opponent Scout" page with search and full dossier; add lines to any repertoire

## 4. Done

- [x] 4.1 `npm run check` passes

## Notes

- 3.3: checked at 1440x900 and 390x844 with a synthetic 120-game Lichess fixture served through
  Playwright. Live data could not be used from the agent sandbox: Lichess `games/user` export
  returns 404 and Chess.com archives return 403 ("crawl too heavy") from its shared egress IP.
  Please smoke-test with a real opponent locally before merging.
- `types/chess.ts` (hot file) only gains the optional `ImportedGame.termination` field.
- Lichess import now always asks for `clocks=true`; PGNs gain `[%clk]` comments, which chess.js
  already ignores in the other importers.
