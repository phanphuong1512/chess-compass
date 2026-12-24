## Why

Owner report (2026-12-24): while studying on a phone, every move scrolled the page down to the coach chat.

## What Changes

- Only the chat box scrolls, not the page (the scroll call itself changed in add-line-plan-arrows).
- On a phone the chat takes the height left under the board instead of growing with every message; the header is
  shorter, and the floating feedback button is hidden during a lesson because it covered Next.
- The plan drawn after a line asks only the servers on phones, so it does not start the local engine there
  (spec mobile-lite).

## Impact

components/study/{LessonSession,FeedbackMenu,StudyWorkspace}.tsx, lib/chess/stockfish.ts; spec repertoire-lessons. No data change.
