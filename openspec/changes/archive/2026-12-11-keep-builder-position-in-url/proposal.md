## Why

The repertoire builder only lived at `/repertoire`. After studying deep into a line (for example
the Max Lange in the Vienna) a reload, or a shared link, dropped the user back on the repertoire
dashboard and the position was lost.

## What Changes

- The builder writes its place into the URL: `/repertoire?r=<repertoireId>&line=<uci.uci…>&ply=<n>`
  (`ply` only when the shown move is not the last one). It uses `history.replaceState`, so moving
  through a line does not fill the back-button history.
- On load, `/repertoire` with those parameters reopens that repertoire with the line and the shown
  move. An unknown repertoire, a malformed move or an illegal move only shortens what is restored;
  the page never fails.
- Pure helpers in `lib/chess/repertoireUrl.ts` (build, parse, replay) with tests.

## Impact

- `components/study/StudyWorkspace.tsx`, new `lib/chess/repertoireUrl.ts`.
- No storage, schema or API change. Training mode leaves the URL alone.
