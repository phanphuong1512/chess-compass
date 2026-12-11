import type { ImportedGame } from '@/types/chess';
import { splitPgnIntoChapters } from '@/lib/chess/pgnParser';
import { indexOpponentGames, type IndexedOpponentSample } from '@/lib/chess/opponentScout';

/**
 * Games from a PGN file, for Scout and Mistake review next to online accounts. The file's player
 * is picked by name; every game in the file is used (the online filters do not apply to it).
 */

/** Files bigger than this are refused before parsing; a few thousand games fit easily. */
export const MAX_PGN_BYTES = 5 * 1024 * 1024;
const RESULTS = new Set(['1-0', '0-1', '1/2-1/2']);

function hash(text: string): string {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 16777619);
  return (h >>> 0).toString(36);
}

const header = (headers: Record<string, string>, key: string) => {
  const v = (headers[key] ?? '').trim();
  return v && v !== '?' && v !== '-' ? v : '';
};

/**
 * Reads every finished game of a PGN text. The platform is taken from the Site / Link tag
 * (chess.com or lichess.org); games from elsewhere count as Lichess, which only changes the label.
 */
export function gamesFromPgnText(text: string): ImportedGame[] {
  const games: ImportedGame[] = [];
  splitPgnIntoChapters(text).forEach(({ headers, body }, index) => {
    const result = header(headers, 'Result') || (body.match(/(1-0|0-1|1\/2-1\/2)\s*$/)?.[1] ?? '');
    const white = header(headers, 'White');
    const black = header(headers, 'Black');
    if (!RESULTS.has(result) || !white || !black || !body) return;
    const site = `${headers.Site ?? ''} ${headers.Link ?? ''}`.toLowerCase();
    const date = header(headers, 'UTCDate') || header(headers, 'Date');
    const pgn = `${Object.entries(headers)
      .map(([k, v]) => `[${k} "${v}"]`)
      .join('\n')}\n\n${body}`;
    const rating = (key: string) => {
      const n = Number(header(headers, key));
      return Number.isFinite(n) && n > 0 ? n : undefined;
    };
    games.push({
      id: `pgn-${hash(pgn)}-${index}`,
      platform: site.includes('chess.com') ? 'chesscom' : 'lichess',
      pgn,
      white,
      black,
      whiteRating: rating('WhiteElo'),
      blackRating: rating('BlackElo'),
      result,
      timeControl: header(headers, 'TimeControl') || undefined,
      date: /^\d{4}\.\d{2}\.\d{2}$/.test(date) ? date.replace(/\./g, '-') : '1970-01-01',
      opening: header(headers, 'Opening') || undefined,
      url: /^https?:\/\//.test(header(headers, 'Link') || header(headers, 'Site')) ? header(headers, 'Link') || header(headers, 'Site') : undefined,
    });
  });
  return games;
}

/** Everyone who plays in the games, most games first (ties by name). */
export function playersInGames(games: ImportedGame[]): Array<{ name: string; games: number }> {
  const counts = new Map<string, { name: string; games: number }>();
  for (const g of games) {
    for (const name of [g.white, g.black]) {
      const key = name.trim().toLowerCase();
      const entry = counts.get(key) ?? { name: name.trim(), games: 0 };
      entry.games++;
      counts.set(key, entry);
    }
  }
  return [...counts.values()].sort((a, b) => b.games - a.games || a.name.localeCompare(b.name));
}

/** A sample of one player's games from a PGN file; its opponent is marked as coming from a file. */
export function pgnSample(games: ImportedGame[], player: string): IndexedOpponentSample {
  const lower = player.trim().toLowerCase();
  const mine = games.filter((g) => g.white.trim().toLowerCase() === lower || g.black.trim().toLowerCase() === lower);
  return indexOpponentGames(
    mine,
    { platform: mine[0]?.platform ?? 'lichess', username: player.trim(), cadence: 'all', rating: null, lastSyncedAt: Date.now(), source: 'pgn' },
    'all'
  );
}
