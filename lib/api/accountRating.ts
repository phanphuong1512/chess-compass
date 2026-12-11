/*
 * "My Elo" from the accounts linked in Settings: the rating Lichess or Chess.com reports for a time
 * control. Lichess is preferred because the builder's move statistics come from the Lichess database.
 * Parsers are pure; the fetchers are thin.
 */

export type RatingPlatform = 'lichess' | 'chesscom';
export type RatingSpeed = 'bullet' | 'blitz' | 'rapid';

export interface AccountRating {
  platform: RatingPlatform;
  username: string;
  speed: RatingSpeed;
  rating: number;
  /** Games played at that speed, when the site says. */
  games: number | null;
  /** Lichess marks a rating provisional when it is uncertain (few or old games). */
  provisional?: boolean;
}

const SPEEDS: RatingSpeed[] = ['blitz', 'rapid', 'bullet'];
const num = (v: unknown) => (typeof v === 'number' && Number.isFinite(v) ? v : null);

/** Lichess /api/user/{name}: perfs.{speed}.rating, with provisional ratings (prov) flagged. */
export function parseLichessRatings(username: string, raw: unknown): AccountRating[] {
  const perfs = (raw as { perfs?: Record<string, { rating?: unknown; games?: unknown; prov?: unknown }> } | null)?.perfs;
  if (!perfs || typeof perfs !== 'object') return [];
  const out: AccountRating[] = [];
  for (const speed of SPEEDS) {
    const p = perfs[speed];
    const rating = num(p?.rating);
    if (!p || rating === null) continue;
    out.push({ platform: 'lichess', username, speed, rating: Math.round(rating), games: num(p.games), provisional: p.prov === true });
  }
  return out;
}

/** Chess.com /pub/player/{name}/stats: chess_{speed}.last.rating, games = win + loss + draw. */
export function parseChessComRatings(username: string, raw: unknown): AccountRating[] {
  if (!raw || typeof raw !== 'object') return [];
  const out: AccountRating[] = [];
  for (const speed of SPEEDS) {
    const s = (raw as Record<string, { last?: { rating?: unknown }; record?: Record<string, unknown> }>)[`chess_${speed}`];
    const rating = num(s?.last?.rating);
    if (!s || rating === null) continue;
    const r = s.record ?? {};
    const games = [r.win, r.loss, r.draw].every((x) => num(x) !== null) ? (r.win as number) + (r.loss as number) + (r.draw as number) : null;
    out.push({ platform: 'chesscom', username, speed, rating: Math.round(rating), games });
  }
  return out;
}

/**
 * The rating to use as "My Elo": Lichess before Chess.com, then the speed with the most games
 * (blitz first on ties), ignoring speeds with fewer than 10 games when another has more, and
 * provisional ratings when a settled one exists.
 */
export function pickMyRating(ratings: AccountRating[]): AccountRating | null {
  if (ratings.length === 0) return null;
  const platform: RatingPlatform = ratings.some((r) => r.platform === 'lichess') ? 'lichess' : 'chesscom';
  const all = ratings.filter((r) => r.platform === platform);
  const settled = all.filter((r) => !r.provisional);
  const own = settled.length > 0 ? settled : all;
  const enough = own.filter((r) => (r.games ?? 10) >= 10);
  const pool = enough.length > 0 ? enough : own;
  return [...pool].sort((a, b) => (b.games ?? 0) - (a.games ?? 0) || SPEEDS.indexOf(a.speed) - SPEEDS.indexOf(b.speed))[0];
}

export async function fetchAccountRatings(platform: RatingPlatform, username: string): Promise<AccountRating[]> {
  const name = encodeURIComponent(username.trim().toLowerCase());
  try {
    if (platform === 'lichess') {
      const res = await fetch(`https://lichess.org/api/user/${name}`, { headers: { Accept: 'application/json' } });
      return res.ok ? parseLichessRatings(username, await res.json()) : [];
    }
    const res = await fetch(`https://api.chess.com/pub/player/${name}/stats`);
    return res.ok ? parseChessComRatings(username, await res.json()) : [];
  } catch {
    return [];
  }
}
