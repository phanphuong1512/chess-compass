## Why
The owner asked that icon-only buttons say what they do on hover, that flip-board use the looped two-arrow icon
(the old rotate icon stays only on Reset), that the toolbar's extra flip button go, and that the eval bar's number fit the bar.

## What Changes
- App-wide hover/focus label for any icon-only control, read from its aria-label or title (native title set aside while shown).
- Flip-board buttons (workspace board, lesson, explorer) use a new looped two-arrow icon; Reset keeps the rotate icon.
- The flip button in the repertoire toolbar is removed (the one beside the board stays, and F still flips).
- Eval bar label is smaller and drops the decimal from 10 pawns up, so it stays inside the 24px bar.

## Impact
`components/ui/IconButtonTips.tsx`, `app/layout.tsx`, `components/icons/FlipBoardIcon.tsx`, `StudyWorkspace.tsx`,
`LessonSession.tsx`, `ExplorerView.tsx`, `EvalBar.tsx`.
