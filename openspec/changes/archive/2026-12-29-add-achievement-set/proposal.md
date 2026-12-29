## Why
The owner asked for the achievement set and the "Achievement unlocked" dialog of a reference
trainer. The current eight milestones have no unlock moment and no tiers.

## What Changes
- Add 15 achievements read from local data: training sessions (1, 10, 100), review-day streaks
  (7, 30, 100), XP (1,000 to 100,000), a flawless session, games in a row inside the repertoire
  (3, 10, 25) and a win in prep against a higher-rated opponent. The eight existing ones stay.
- Each achievement has a tier (bronze, silver, gold) shown as the medal colour once unlocked.
- An "Achievement unlocked" dialog shows each newly unlocked achievement, with View all and Close.
- Achievements award no XP (out of scope: XP stays review-only so the leaderboard stays traceable).

## Impact
- `lib/progress/achievements.ts` (+ tests), `components/study/AchievementsView.tsx`,
  new `components/study/AchievementUnlocked.tsx`, `components/study/StudyWorkspace.tsx`, `lib/i18n/vi.ts`.
- No schema change; "seen" achievements are kept in localStorage per user.
