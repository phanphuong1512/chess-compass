## Why

The owner asked for leagues on the weekly leaderboard: a ladder of chess-piece leagues that lights
up up to the player's league, a promotion zone, and pages of 30 players.

## What Changes

- Six leagues, one per piece: Bronze (pawn), Silver (knight), Gold (bishop), Platinum (rook),
  Emerald (queen), Diamond (king). Everyone starts in Bronze.
- At the end of each week (Monday 00:00 UTC) the top 8 players of a league with XP that week move
  up one league; players with no XP that week move down one (never below Bronze).
- Leagues are replayed from the stored review logs (`lib/progress/leagues.ts`); no new table, no cron.
- Week view: the league ladder (reached leagues lit, others grey), the caller's league only, a
  promotion zone around the players who would move up, time left in the week.
- Every view: 30 players a page, with a jump to the caller's page. Up to 1000 players are returned.
- Piece art: the cburnett white pieces already shipped with chessground (GPLv2+), recoloured per league.

## Impact

- `lib/db/leaderboardRepository.ts`, `components/study/LeaderboardView.tsx`, new `LeagueStrip.tsx`.
- The weekly rank (account card, profile) is now the rank inside the player's league.
