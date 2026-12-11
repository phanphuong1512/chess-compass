## Why

The owner asked to drop the Explorer tab from the board's side panel (Builder · Opponent · Comments ·
Explorer · Info). The Builder tab already lists the moves with games, probability and coverage, and the
Opening explorer page stays in the main navigation.

## What Changes

- The side panel has four tabs: Builder, Opponent, Comments, Info.
- `components/study/ExplorerPanel.tsx`, used only by that tab, is deleted.

## Impact

- `components/study/StudyWorkspace.tsx`; one component removed. No data change.
