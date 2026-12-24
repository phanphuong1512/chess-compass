## Why

A read of the 2026-12-21 commits found two bugs, and the owner asked for both fixes and for one style
across the bottom-right notices (2026-12-24).

- Lessons called a bad move "good too" when it was only the opponent's move in a repertoire of the other colour.
- Merging repertoires ignored a failed save and went on to delete the sources, so moves could be lost;
  a failed delete was silent.
- The four corner notices each had their own radius, border, shadow, width and position, and covered each other.

## What Changes

- Alternatives come only from repertoires of the trained colour.
- Merge saves on the server first, deletes only after that, and shows an error notice on failure.
- `CornerNotice` is the one shell for corner notices, stacked in one column. The streak card loses its
  timer bar; hovering or focusing holds any notice that closes by itself.

## Impact

lib/chess/lineMoveFeedback.ts, components/study/{StudyWorkspace,CornerNotice,ActionToast,StreakCard,FeedbackPrompt,BuildFromGamesModal}.tsx,
DESIGN.md; specs repertoire-dag, user-progress. No data change.
