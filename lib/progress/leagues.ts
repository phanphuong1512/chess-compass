/**
 * Weekly leagues, replayed from real weekly XP so no extra state is stored: everyone starts in the
 * first league; at the end of each week the top PROMOTE_COUNT players of a league with XP that week
 * move up one league, and players with no XP that week move down one (never below the first).
 */
export const LEAGUES = [
  { id: 'bronze', piece: 'pawn', name: 'Bronze' },
  { id: 'silver', piece: 'knight', name: 'Silver' },
  { id: 'gold', piece: 'bishop', name: 'Gold' },
  { id: 'platinum', piece: 'rook', name: 'Platinum' },
  { id: 'emerald', piece: 'queen', name: 'Emerald' },
  { id: 'diamond', piece: 'king', name: 'Diamond' },
] as const;

export type LeaguePiece = (typeof LEAGUES)[number]['piece'];
export const PROMOTE_COUNT = 8;
export const TOP_LEAGUE = LEAGUES.length - 1;

/** Week number counted from 1970-01-05 (a Monday), from a UTC day number. */
export const weekOfDay = (day: number) => Math.floor((day + 3) / 7);

/** Who moves up this week: the top PROMOTE_COUNT with XP, unless already in the top league. */
export function promotedIds(league: number, standings: Array<{ id: string; xp: number }>): Set<string> {
  if (league >= TOP_LEAGUE) return new Set();
  return new Set(
    [...standings]
      .filter((s) => s.xp > 0)
      .sort((a, b) => b.xp - a.xp || a.id.localeCompare(b.id))
      .slice(0, PROMOTE_COUNT)
      .map((s) => s.id)
  );
}

/**
 * League of every user at the start of `currentWeek`, replaying the finished weeks.
 * `weeklyXp` maps week -> user -> XP earned that week.
 */
export function replayLeagues(userIds: string[], weeklyXp: Map<number, Map<string, number>>, currentWeek: number): Map<string, number> {
  const league = new Map(userIds.map((id) => [id, 0]));
  const weeks = [...weeklyXp.keys()].filter((w) => w < currentWeek).sort((a, b) => a - b);
  if (weeks.length === 0) return league;
  for (let w = weeks[0]; w < currentWeek; w++) {
    const xp = weeklyXp.get(w) ?? new Map<string, number>();
    const next = new Map(league);
    for (let l = 0; l <= TOP_LEAGUE; l++) {
      const members = userIds.filter((id) => league.get(id) === l);
      if (members.length === 0) continue;
      const up = promotedIds(l, members.map((id) => ({ id, xp: xp.get(id) ?? 0 })));
      for (const id of members) {
        if (up.has(id)) next.set(id, l + 1);
        else if ((xp.get(id) ?? 0) === 0 && l > 0) next.set(id, l - 1);
      }
    }
    for (const [id, l] of next) league.set(id, l);
  }
  return league;
}
