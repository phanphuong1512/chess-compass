## 1. Data

- [x] 1.1 `lib/chess/repertoireExtras.ts`: opening family of a repertoire, Lichess puzzle key, master positions, round-robin merge, progress store helpers; tests
- [x] 1.2 `/api/puzzles/next?opening=` (validated key) and `/api/lichess/masters-pgn?id=` (validated id)

## 2. UI

- [x] 2.1 Master Games and Tactics cards after the chapters
- [x] 2.2 Master game reader dialog (list, replay, leaves-repertoire marker, read on reaching the end)
- [x] 2.3 Tactics dialog reusing the puzzle trainer with the opening source
- [x] 2.4 Vietnamese strings; browser check at 1440 and 390 px

## Notes
- 2026-12-11 claude: done; checked the cards, the master game reader (read on reaching the last move) and opening tactics at 1440 px. open: progress is device-local; the repertoire card does not show tactics/master counts yet
