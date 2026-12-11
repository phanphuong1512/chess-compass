## Why
The owner asked for the chapters panel to drop the "Main line" / "After e5" headings and keep only collapsible rows that
can be dragged, renamed, removed and trained from a chosen side; "+ Chapter" should make a folder lines can be dragged into,
and "+ Position" should open an Add position dialog (FEN, board editor, side to move, castling, en passant).

## What Changes
- Chapters panel: no section headings; top-level branches render directly, each opening onto its own branches.
- Every row: 6-dot grip on hover to reorder among siblings; ⋮ menu with a "Play as" white/black king switch,
  Learn mode (trains that branch from the chosen side), Rename, Remove (deletes the branch's first move and its subtree, after a confirm).
- "+ Chapter" adds a renamable folder; top-level branches drag into and out of it. Removing a folder keeps its lines.
- "+ Position" opens the Add position dialog; the position is saved in the panel and shown on the board.
- Names, order, sides and folders are kept per repertoire in this browser (`cc_sidebar_prefs:<id>`).

## Impact
- `lib/chess/chapterTreePrefs.ts`, `lib/chess/fenEditor.ts` (+ tests)
- `components/study/ChapterTreeRows.tsx`, `AddPositionDialog.tsx`, `StudyChaptersSidebar.tsx`, `StudyWorkspace.tsx`, `lib/i18n/vi.ts`
- No schema change; prefs are device-local.
