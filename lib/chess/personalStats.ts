import { Chess } from 'chess.js';
import type { ImportedGame } from '@/types/chess';
import { lookupOpeningByFen } from '@/lib/chess/openings';
import { openingFromEcoUrl } from '@/lib/chess/opponentScout';
import { timeClassOf, type TimeClass } from '@/lib/chess/scoutFilters';
import { INITIAL_CP, cpOf, gameAccuracy } from '@/lib/chess/lichessModel';

/**
 * Figures for the user's own Statistics page, computed from their imported games. Pure.
 */

export interface StatsAccount {
  platform: 'lichess' | 'chesscom';
  username: string;
}

export interface StatsFilters {
  /** `${platform}-${username}` or 'all'. */
  account: string;
  platform: 'all' | 'lichess' | 'chesscom';
  color: 'both' | 'white' | 'black';
  timeClass: 'all' | TimeClass;
  /** Days back from `now`, or 'all'. */
  period: 'all' | number;
}

/** The colour the user played, or null when none of the accounts is in the game. */
export function userColorOf(game: ImportedGame, accounts: StatsAccount[]): 'white' | 'black' | null {
  const mine = accounts.filter((a) => a.platform === game.platform);
  const pool = mine.length > 0 ? mine : accounts;
  const lower = (s: string) => s.trim().toLowerCase();
  if (pool.some((a) => lower(a.username) === lower(game.white))) return 'white';
  if (pool.some((a) => lower(a.username) === lower(game.black))) return 'black';
  return game.userSide ?? null;
}

export function scoreOf(game: ImportedGame, color: 'white' | 'black'): number | null {
  if (game.result === '1/2-1/2') return 0.5;
  if (game.result === '1-0') return color === 'white' ? 1 : 0;
  if (game.result === '0-1') return color === 'black' ? 1 : 0;
  return null;
}

export function filterGames(
  games: ImportedGame[],
  accounts: StatsAccount[],
  f: StatsFilters,
  now: number
): Array<{ game: ImportedGame; color: 'white' | 'black'; score: number }> {
  const out: Array<{ game: ImportedGame; color: 'white' | 'black'; score: number }> = [];
  const seen = new Set<string>();
  const scoped = f.account === 'all' ? accounts : accounts.filter((a) => `${a.platform}-${a.username}` === f.account);
  for (const game of games) {
    const key = `${game.platform}:${game.id}`;
    if (seen.has(key)) continue;
    seen.add(key);
    if (f.platform !== 'all' && game.platform !== f.platform) continue;
    // A side chosen at PGN import belongs to no account, so one account's numbers leave it out.
    const color = userColorOf(f.account === 'all' ? game : { ...game, userSide: undefined }, scoped);
    if (!color) continue;
    if (f.color !== 'both' && color !== f.color) continue;
    if (f.timeClass !== 'all' && timeClassOf(game.timeControl) !== f.timeClass) continue;
    if (f.period !== 'all') {
      const t = Date.parse(`${game.date}T00:00:00Z`);
      if (!Number.isFinite(t) || t < now - f.period * 86_400_000) continue;
    }
    const score = scoreOf(game, color);
    if (score === null) continue;
    out.push({ game, color, score });
  }
  return out;
}

/** The game's opening name: the platform's, the PGN header, the deepest named position, or the Chess.com URL. */
export function openingNameOf(game: ImportedGame): { name: string; eco: string } {
  let header: Record<string, string | null> = {};
  const c = new Chess();
  try {
    c.loadPgn(game.pgn);
    header = c.getHeaders() as Record<string, string | null>;
  } catch {
    return { name: game.opening ?? 'Unknown opening', eco: '' };
  }
  let name: string | null = game.opening ?? header.Opening ?? null;
  let eco = header.ECO ?? '';
  if (!name) {
    const replay = new Chess();
    const moves = c.history();
    for (let i = 0; i < Math.min(30, moves.length); i++) {
      replay.move(moves[i]);
      const hit = lookupOpeningByFen(replay.fen());
      if (hit) {
        name = hit.name;
        eco = hit.eco;
      }
    }
  }
  if (!name && header.ECOUrl) name = openingFromEcoUrl(header.ECOUrl);
  return { name: name ?? 'Unknown opening', eco };
}

/** Rating points in one time class, oldest first; rated games only when there are any. */
export function ratingSeries(
  games: Array<{ game: ImportedGame; color: 'white' | 'black' }>,
  timeClass: TimeClass
): Array<{ date: string; rating: number }> {
  const inClass = games.filter((g) => timeClassOf(g.game.timeControl) === timeClass);
  const rated = inClass.filter((g) => g.game.rated !== false);
  const pool = rated.length > 0 ? rated : inClass;
  return pool
    .map((g) => ({ date: g.game.date, rating: (g.color === 'white' ? g.game.whiteRating : g.game.blackRating) ?? 0 }))
    .filter((p) => p.rating > 0)
    .sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0));
}

export function timeClassCounts(games: ImportedGame[]): Record<TimeClass, number> {
  const counts: Record<TimeClass, number> = { bullet: 0, blitz: 0, rapid: 0, classical: 0, daily: 0 };
  for (const g of games) counts[timeClassOf(g.timeControl)]++;
  return counts;
}

/**
 * Average accuracy (the platform's, else the Lichess formula on its analysis) and blunders per game
 * (Lichess judgements of the user's own moves). Games without either are left out of that figure.
 */
export function accuracyStats(games: Array<{ game: ImportedGame; color: 'white' | 'black' }>): {
  avgAccuracy: number | null;
  accuracyGames: number;
  blundersPerGame: number | null;
  judgedGames: number;
} {
  const accs: number[] = [];
  let blunders = 0;
  let judged = 0;
  for (const { game, color } of games) {
    const side = color === 'white' ? 'w' : 'b';
    const platformAcc = game.accuracies ? game.accuracies[color] : undefined;
    const analysis = game.rawAnalysis;
    if (typeof platformAcc === 'number') accs.push(platformAcc);
    else if (analysis && analysis.length > 0) {
      const cps = [INITIAL_CP, ...analysis.map((a) => cpOf({ cp: a.eval ?? null, mate: a.mate ?? null }))];
      const acc = gameAccuracy(cps)[side];
      if (acc !== null) accs.push(acc);
    }
    if (analysis && analysis.length > 0) {
      judged++;
      analysis.forEach((a, i) => {
        const mover = i % 2 === 0 ? 'w' : 'b';
        if (mover === side && a.judgment?.name === 'Blunder') blunders++;
      });
    }
  }
  return {
    avgAccuracy: accs.length ? Math.round((accs.reduce((a, b) => a + b, 0) / accs.length) * 10) / 10 : null,
    accuracyGames: accs.length,
    blundersPerGame: judged ? Math.round((blunders / judged) * 10) / 10 : null,
    judgedGames: judged,
  };
}
