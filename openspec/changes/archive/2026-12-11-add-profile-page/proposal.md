## Why
The owner asked for an account card and a "My profile" page like ChessAtlas: the sidebar footer
only showed an email, and level, streaks and review history were scattered or missing.

## What Changes
- Sidebar footer for signed-in users becomes an account card: avatar, public name, level, total XP
  and a progress bar to the next level. Its menu opens upward with My profile, the public-name
  editor, a dark-mode switch, a language submenu and Sign out.
- New `/profile` page: avatar, name, level with progress, chips for weekly rank, total XP, current
  streak and best streak; a one-year heatmap of drill reviews per day; the achievements grid.
- `GET /api/leaderboard?me=1` returns the caller's whole row (name, XP, level, streak, rank).
- Pure helpers with tests: `bestStreakFor` (lib/progress/xp.ts), `reviewHeatmap` (lib/progress/heatmap.ts).

No new storage; every number comes from review logs, repertoires and games already stored.

## Impact
- Code: components/study/{StudySidebar,ProfileView,AchievementsView,SettingsMenu,useMyProgress},
  app/(workspace)/profile, lib/navigation/routes.ts, app/api/leaderboard/route.ts, lib/progress.
