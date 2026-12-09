import { LocalizedError } from '@/lib/i18n';
import type { ImportedGame } from '@/types/chess';
import { mapChessComGame, type ChessComGame } from './gameMapping';

const CHESSCOM_API_BASE = 'https://api.chess.com/pub/player';
const USER_AGENT = 'ChessCompass/1.0 (chess-compass; contact@chesscompass.app)';

interface ChessComArchive {
  archives: string[];
}

interface ChessComGamesResponse {
  games: ChessComGame[];
}

export interface ChessComProfile {
  avatar?: string;
  player_id: number;
  id: string;
  url: string;
  name?: string;
  username: string;
  title?: string;
  status: string;
  country: string;
}

export function chessComRequestInit(
  isBrowser: boolean = typeof window !== 'undefined'
): RequestInit | undefined {
  if (isBrowser) return undefined;
  return { headers: { 'User-Agent': USER_AGENT } };
}

// Fetch player profile from Chess.com
export async function fetchChessComProfile(username: string): Promise<ChessComProfile | null> {
  try {
    const cleanUsername = username.trim().toLowerCase();
    const res = await fetch(
      `${CHESSCOM_API_BASE}/${encodeURIComponent(cleanUsername)}`,
      chessComRequestInit()
    );
    if (!res.ok) return null;
    return await res.json();
  } catch {
    return null;
  }
}

export interface ChessComGamesOptions {
  /** Only archives (months) that overlap [since, until], in ms since epoch. Replaces `months`. */
  since?: number | null;
  until?: number | null;
  /** Keep a game only when this returns true (e.g. the Scout filters). */
  accept?: (game: ImportedGame) => boolean;
  /** Stop once this many accepted games are in, newest first. */
  max?: number;
  /** Called with the number of accepted games after each month. */
  onProgress?: (games: number) => void;
}

/** Year and month (1-12) of an archive URL such as `.../games/2025/03`. */
export function archiveMonth(url: string): { year: number; month: number } | null {
  const m = /\/(\d{4})\/(\d{2})\/?$/.exec(url);
  return m ? { year: Number(m[1]), month: Number(m[2]) } : null;
}

/**
 * The archives that hold games in [since, until], newest first. Archives exist only for months
 * the player played, so the window, not a count of archives, decides which ones are needed.
 */
export function archivesInWindow(archives: string[], since: number | null, until: number | null): string[] {
  const key = (y: number, m: number) => y * 12 + (m - 1);
  const lo = since === null ? -Infinity : key(new Date(since).getUTCFullYear(), new Date(since).getUTCMonth() + 1);
  const hi = until === null ? Infinity : key(new Date(until).getUTCFullYear(), new Date(until).getUTCMonth() + 1);
  return archives
    .map((url) => ({ url, at: archiveMonth(url) }))
    .filter((a): a is { url: string; at: { year: number; month: number } } => a.at !== null)
    .filter((a) => {
      const k = key(a.at.year, a.at.month);
      return k >= lo && k <= hi;
    })
    .sort((a, b) => key(b.at.year, b.at.month) - key(a.at.year, a.at.month))
    .map((a) => a.url);
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

/** One monthly archive, retried on rate limits and server errors. Throws if it never loads. */
async function fetchArchive(url: string): Promise<ChessComGame[]> {
  let status = 0;
  for (let attempt = 0; attempt < 4; attempt++) {
    if (attempt > 0) await sleep(800 * 2 ** (attempt - 1));
    try {
      const res = await fetch(url, chessComRequestInit());
      if (res.ok) {
        const data: ChessComGamesResponse = await res.json();
        return data.games ?? [];
      }
      status = res.status;
      if (res.status === 404) return [];
      if (res.status !== 429 && res.status < 500) break;
    } catch {
      status = 0;
    }
  }
  const at = archiveMonth(url);
  const label = at ? `${at.year}-${String(at.month).padStart(2, '0')}` : url;
  throw status
    ? new LocalizedError('Chess.com did not return the games for {month} (HTTP {status}). Try again in a minute.', { month: label, status })
    : new LocalizedError('Chess.com did not return the games for {month}. Try again in a minute.', { month: label });
}

// Fetch games from Chess.com, newest first.
export async function fetchChessComGames(
  username: string,
  months: number = 2,
  options: ChessComGamesOptions = {}
): Promise<ImportedGame[]> {
  const cleanUsername = username.trim().toLowerCase();
  // First get archives list
  const archiveRes = await fetch(
    `${CHESSCOM_API_BASE}/${encodeURIComponent(cleanUsername)}/games/archives`,
    chessComRequestInit()
  );

  if (archiveRes.status === 404) {
    throw new LocalizedError('Chess.com player "{name}" was not found.', { name: username });
  }

  if (!archiveRes.ok) {
    throw new LocalizedError('Chess.com API error: HTTP {status}', { status: archiveRes.status });
  }

  const archiveData: ChessComArchive = await archiveRes.json();
  const archives = archiveData.archives || [];
  if (archives.length === 0) {
    return [];
  }

  const windowed = 'since' in options || 'until' in options;
  const wanted = windowed
    ? archivesInWindow(archives, options.since ?? null, options.until ?? null)
    : archivesInWindow(archives, null, null).slice(0, Math.max(1, months));

  const accept = options.accept ?? (() => true);
  const max = options.max ?? Infinity;
  const allGames: ImportedGame[] = [];

  // A few months at a time, newest first, so a capped sample stops early.
  const BATCH = 3;
  for (let i = 0; i < wanted.length && allGames.length < max; i += BATCH) {
    const batch = await Promise.all(wanted.slice(i, i + BATCH).map(fetchArchive));
    for (const games of batch) {
      // An archive lists its month oldest first.
      for (let j = games.length - 1; j >= 0; j--) {
        const mapped = mapChessComGame(games[j]);
        if (mapped && accept(mapped)) allGames.push(mapped);
      }
    }
    options.onProgress?.(Math.min(allGames.length, max));
  }

  return Number.isFinite(max) ? allGames.slice(0, max) : allGames;
}
