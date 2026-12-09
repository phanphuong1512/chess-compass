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

// Fetch recent games from Chess.com
export async function fetchChessComGames(
  username: string,
  months: number = 2
): Promise<ImportedGame[]> {
  const cleanUsername = username.trim().toLowerCase();
  // First get archives list
  const archiveRes = await fetch(
    `${CHESSCOM_API_BASE}/${encodeURIComponent(cleanUsername)}/games/archives`,
    chessComRequestInit()
  );

  if (archiveRes.status === 404) {
    throw new Error(`Chess.com player "${username}" was not found.`);
  }

  if (!archiveRes.ok) {
    throw new Error(`Chess.com API error: HTTP ${archiveRes.status}`);
  }

  const archiveData: ChessComArchive = await archiveRes.json();
  const archives = archiveData.archives || [];
  if (archives.length === 0) {
    return [];
  }

  const recentArchives = archives.slice(-months);
  const allGames: ImportedGame[] = [];

  for (const archiveUrl of recentArchives) {
    try {
      const gamesRes = await fetch(archiveUrl, chessComRequestInit());
      if (!gamesRes.ok) continue;

      const gamesData: ChessComGamesResponse = await gamesRes.json();
      if (!gamesData.games) continue;

      for (const game of gamesData.games) {
        const mapped = mapChessComGame(game);
        if (mapped) allGames.push(mapped);
      }
    } catch {
      // skip failed archives
    }
  }

  // Sort games most recent first
  allGames.reverse();
  return allGames;
}
