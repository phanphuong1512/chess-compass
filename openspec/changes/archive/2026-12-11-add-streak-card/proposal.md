## Why

The owner asked for the streak card course sites show in the bottom-right corner ("Streak of 1 day"
with the week's days and today ticked), developed further.

## What Changes

- A card above the feedback button: flame tile with the streak count, "Streak of N days", the last seven
  days (today last, ticked when reviewed) and the best streak. It hides itself after 9 s (a timer bar;
  hover pauses it) or with ×.
- It appears once a day after the first review of the day, and once in the evening (local hour ≥ 18)
  when a streak would be lost without a review today ("Keep your N-day streak").
- Built from the review log in this browser with the leaderboard's UTC-day rule (`streakFor`), so the
  number matches the leaderboard. Pure helper `lib/progress/streakWeek.ts` with tests.

## Impact

- New `lib/progress/streakWeek.ts` (+ test), `components/study/StreakCard.tsx`; mounted in
  `StudyWorkspace.tsx`; Vietnamese strings. No storage or API change (shown-today flags in localStorage).
