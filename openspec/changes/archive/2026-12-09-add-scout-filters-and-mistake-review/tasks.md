## 1. Library

- [x] 1.1 `lib/chess/scoutFilters.ts`: filters, defaults, time-class reader, window, Chess.com months, Lichess options, describe; tests
- [x] 1.2 `fetchLichessGames` options (speeds, rated/casual/any, since/until) via a tested query builder; `rated` on `ImportedGame`
- [x] 1.3 `fetchAndIndexOpponent` accepts filters; `PlyEval.best` kept from Lichess analysis
- [x] 1.4 `lib/chess/mistakes.ts`: the account's own mistakes, summary; tests
- [x] 1.5 `lib/chess/dossier/report.ts`: player card, families, rivals, psychology radar, time report, gambits, endgame classes, position explorer; tests

## 2. Mistake review

- [x] 2.1 Rename in sidebar and header
- [x] 2.2 Account bar (platform, username, period), remembered between visits
- [x] 2.3 Engine pass for unanalysed games; best move on demand
- [x] 2.4 Remove hard-coded drills and the old view

## 3. Scout

- [x] 3.1 Filters panel with defaults, custom range, Reset, Apply
- [x] 3.2 Mode tabs beside the report after loading; removed from the search form
- [x] 3.3 Report in the requested section order, all sections ungated

## 4. Verify

- [x] 4.1 `npm run check`
- [x] 4.2 Browser check at 1440 and 390, light and dark
