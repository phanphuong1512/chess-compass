## Why
The owner asked for a ChessAtlas-style leaderboard: week, month and all-time standings, a podium
for the top three, and a card with the user's own rank and level. Achievements now live on the
profile page, so the sidebar no longer lists them, and the public name is edited only in Settings.

## What Changes
- `GET /api/leaderboard?period=week|month|all` (default week). Each entry and `me` gain `xp`
  (XP in the period, the ranking key) and entries gain `totalXp`. Month starts on the 1st,
  00:00 UTC; all time ranks by total XP.
- Leaderboard page: period switch; podium for the top three players with XP; rows with rank,
  initials avatar, level, XP bar relative to the leader, streak and XP; side card with the user's
  rank (or "Not ranked yet" with no XP in the period), a level ring and XP to the next level.
- Sidebar: Achievements item removed (still reachable at /achievements; shown on My profile).
  Account menu: name editor removed (Settings has it).

## Impact
- Code: lib/progress/xp.ts, lib/db/leaderboardRepository.ts, app/api/leaderboard/route.ts,
  components/study/{LeaderboardView,StudySidebar,ProfileView,useMyProgress}.
