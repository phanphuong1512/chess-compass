## Why

The owner asked for the two extra cards course sites show under a repertoire's chapters: Master Games
(read real master games of the opening, "0/20 games") and Tactics (puzzles from games of the opening,
"0/20 puzzles"). Both give practice beyond the drilled moves, with real data only.

## What Changes

- Two cards after the chapters on the repertoire overview page, in the same style as chapter cards:
  progress ring, count, and a Read / Train button.
- **Master Games**: games from the Lichess Masters database that reach the repertoire's positions
  (`topGames` at the common trunk and at each chapter's key position, merged round-robin, at most 20,
  no duplicates). A reader dialog lists them, replays each one move by move, and marks the move where
  the game leaves the repertoire. A game counts as read once it is played to the end.
- **Tactics**: Lichess puzzles whose source game is in the repertoire's opening family
  (`/api/puzzle/next?angle=<Opening_Family>`), solved in the existing puzzle trainer inside a dialog.
  Goal 20; a puzzle counts once, when solved without a mistake or the solution.
- The opening family is the deepest ECO name on the moves all lines share (1.e4 c6 → Caro-Kann Defense);
  with none, the most common chapter family; with neither, the Tactics card is not shown.
- Progress (read game ids, solved puzzle ids) is kept per repertoire in this browser (localStorage);
  the master game list is cached there for 7 days.

## Impact

- New: `lib/chess/repertoireExtras.ts` (+ test), `components/study/MasterGamesDialog.tsx`,
  `components/study/RepertoireExtraCards.tsx`, `app/api/lichess/masters-pgn/route.ts`.
- Changed: `app/api/puzzles/next/route.ts` (accepts `opening`), `components/study/PuzzlesView.tsx`
  (optional fixed source and solve callback), `components/study/ChapterBrowser.tsx` (extra cards slot),
  `components/study/RepertoireDetail.tsx`, `lib/i18n/vi.ts`.
- No schema change. No new dependency. Progress is device-local, not synced.
