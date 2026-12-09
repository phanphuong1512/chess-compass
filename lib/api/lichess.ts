import { LocalizedError, tk } from '@/lib/i18n';
import type {
  ExplorerResult,
  ImportedGame,
  LichessCloudEval,
  LichessTablebase,
  LichessUser,
} from '@/types/chess';
import { mapLichessGame } from './gameMapping';

const EXPLORER_BASE = 'https://explorer.lichess.ovh';
const LICHESS_API_BASE = 'https://lichess.org/api';
const TABLEBASE_BASE = 'https://tablebase.lichess.ovh';

export class LichessAuthError extends LocalizedError {
  constructor() {
    super('Lichess requires a Personal Access Token to query the Opening Explorer.');
    this.name = 'LichessAuthError';
  }
}

export interface ExplorerOptions {
  variant?: string;
  speeds?: string[];
  ratings?: number[];
  moves?: number;
  recentGames?: number;
  token?: string;
}

// Get saved token from browser localStorage
export function getSavedLichessToken(): string {
  if (typeof window !== 'undefined') {
    return localStorage.getItem('cc_lichess_token')?.trim() || localStorage.getItem('hb_lichess_token')?.trim() || '';
  }
  return '';
}

// Query Lichess Opening Explorer (Community Database)
export async function queryExplorer(
  fen: string,
  options: ExplorerOptions = {}
): Promise<ExplorerResult> {
  const token = options.token || getSavedLichessToken();

  const params = new URLSearchParams({
    fen,
    variant: options.variant ?? 'standard',
    speeds: (options.speeds ?? ['rapid', 'classical', 'blitz']).join(','),
    ratings: (options.ratings ?? [1600, 1800, 2000, 2200, 2500]).join(','),
    moves: String(options.moves ?? 12),
    recentGames: String(options.recentGames ?? 4),
    mode: 'lichess',
  });

  // Try Next.js server proxy first to avoid client CORS / header restrictions
  const proxyUrl = `/api/lichess/explorer?${params.toString()}`;
  const headers: Record<string, string> = {
    Accept: 'application/json',
  };
  if (token) {
    headers['x-lichess-token'] = token;
  }

  try {
    const res = await fetch(proxyUrl, { headers });
    if (res.status === 401) {
      throw new LichessAuthError();
    }
    if (res.ok) {
      const data: ExplorerResult = await res.json();
      return data;
    }
  } catch (err) {
    if (err instanceof LichessAuthError) throw err;
  }

  // Fallback direct request if proxy is unavailable (e.g. static export)
  const directHeaders: Record<string, string> = {
    Accept: 'application/json',
  };
  if (token) {
    directHeaders.Authorization = `Bearer ${token}`;
  }

  const directParams = new URLSearchParams({
    fen,
    variant: options.variant ?? 'standard',
    speeds: (options.speeds ?? ['rapid', 'classical', 'blitz']).join(','),
    ratings: (options.ratings ?? [1600, 1800, 2000, 2200, 2500]).join(','),
    moves: String(options.moves ?? 12),
    recentGames: String(options.recentGames ?? 4),
  });

  const directRes = await fetch(`${EXPLORER_BASE}/lichess?${directParams.toString()}`, {
    headers: directHeaders,
  });

  if (directRes.status === 401) {
    throw new LichessAuthError();
  }

  if (!directRes.ok) {
    throw new LocalizedError('Lichess Explorer error: HTTP {status}', { status: directRes.status });
  }

  return directRes.json();
}

// Query Lichess Masters Explorer (FIDE 2200+ Master Games from 1952)
export async function queryMastersExplorer(
  fen: string,
  options: ExplorerOptions = {}
): Promise<ExplorerResult> {
  const token = options.token || getSavedLichessToken();

  const params = new URLSearchParams({
    fen,
    moves: String(options.moves ?? 12),
    mode: 'masters',
  });

  const headers: Record<string, string> = {
    Accept: 'application/json',
  };
  if (token) {
    headers['x-lichess-token'] = token;
  }

  const res = await fetch(`/api/lichess/explorer?${params.toString()}`, { headers });
  if (res.status === 401) {
    throw new LichessAuthError();
  }
  if (!res.ok) {
    throw new LocalizedError('Masters Explorer error: HTTP {status}', { status: res.status });
  }

  return res.json();
}

// Query Player-Specific Explorer (OpeningTree mode)
export async function queryPlayerExplorer(
  fen: string,
  username: string,
  color: 'white' | 'black',
  options: ExplorerOptions = {}
): Promise<ExplorerResult> {
  const token = options.token || getSavedLichessToken();

  const params = new URLSearchParams({
    fen,
    player: username,
    color,
    variant: options.variant ?? 'standard',
    speeds: (options.speeds ?? ['rapid', 'classical', 'blitz']).join(','),
    modes: 'rated',
    recentGames: String(options.recentGames ?? 4),
    mode: 'player',
  });

  const headers: Record<string, string> = {
    Accept: 'application/json',
  };
  if (token) {
    headers['x-lichess-token'] = token;
  }

  const res = await fetch(`/api/lichess/explorer?${params.toString()}`, { headers });
  if (res.status === 401) {
    throw new LichessAuthError();
  }
  if (!res.ok) {
    throw new LocalizedError('Player Explorer error: HTTP {status}', { status: res.status });
  }

  return res.json();
}

export function lichessRequestHeaders(
  extra: Record<string, string> = {},
  isBrowser: boolean = typeof window !== 'undefined'
): Record<string, string> {
  return isBrowser ? { ...extra } : { ...extra, 'User-Agent': 'ChessCompass/1.0' };
}

// Query Lichess Cloud Engine Evaluation (Depth 50-75+ Stockfish)
// Completely free and open — No authentication required!
export async function fetchCloudEval(
  fen: string,
  multiPv: number = 1
): Promise<LichessCloudEval | null> {
  try {
    const params = new URLSearchParams({
      fen,
      multiPv: String(multiPv),
    });
    const res = await fetch(`${LICHESS_API_BASE}/cloud-eval?${params.toString()}`, {
      headers: lichessRequestHeaders({ Accept: 'application/json' }),
      next: { revalidate: 3600 },
    });

    if (res.status === 404) {
      return null; // Position not evaluated in cloud cluster yet
    }

    if (!res.ok) return null;
    return await res.json();
  } catch {
    return null;
  }
}

// Query Lichess 7-piece Syzygy Endgame Tablebase
// Completely free and open — No authentication required!
export async function fetchTablebase(fen: string): Promise<LichessTablebase | null> {
  // Quick count to ensure <= 7 pieces before calling
  const pieceCount = fen.split(' ')[0].replace(/[\/1-8]/g, '').length;
  if (pieceCount > 7) return null;

  try {
    const res = await fetch(`${TABLEBASE_BASE}/standard?fen=${encodeURIComponent(fen)}`, {
      headers: lichessRequestHeaders({ Accept: 'application/json' }),
    });

    if (!res.ok) return null;
    return await res.json();
  } catch {
    return null;
  }
}

// Verify a Lichess Personal Access Token
export async function verifyLichessToken(
  token: string
): Promise<{ valid: boolean; user?: LichessUser; /** An i18n key. */ error?: string }> {
  if (!token.trim()) {
    return { valid: false, error: tk('Paste a token first.') };
  }

  try {
    const res = await fetch(`${LICHESS_API_BASE}/account`, {
      headers: lichessRequestHeaders({ Authorization: `Bearer ${token.trim()}` }),
    });

    if (res.status === 401) {
      return { valid: false, error: tk('Lichess did not accept this token: it is wrong or has expired.') };
    }

    if (!res.ok) {
      return { valid: false, error: tk('Lichess could not check the token. Try again later.') };
    }

    const user: LichessUser = await res.json();
    return { valid: true, user };
  } catch (err) {
    return { valid: false, error: tk('Could not reach Lichess.') };
  }
}

// Fetch user profile from Lichess
export async function fetchLichessUser(username: string): Promise<LichessUser | null> {
  try {
    const res = await fetch(`${LICHESS_API_BASE}/user/${encodeURIComponent(username)}`, {
      headers: lichessRequestHeaders({ Accept: 'application/json' }),
    });
    if (!res.ok) return null;
    return await res.json();
  } catch {
    return null;
  }
}

// Fetch recent games from Lichess (Real NDJSON stream)
export type LichessSpeed = 'ultraBullet' | 'bullet' | 'blitz' | 'rapid' | 'classical' | 'correspondence';

export interface LichessGamesOptions {
  /** Lichess speed filter, e.g. 'blitz', or several speeds. Omit for every speed. */
  perfType?: LichessSpeed | LichessSpeed[];
  /** 'rated' (default) keeps only rated games, 'casual' only casual ones, 'any' both. */
  rated?: 'rated' | 'casual' | 'any';
  /** Only games started at or after this time (ms since epoch). */
  since?: number;
  /** Only games started at or before this time (ms since epoch). */
  until?: number;
  /** Called with the number of games received so far while the export streams in. */
  onProgress?: (games: number) => void;
}

/** Query string for the Lichess game export, kept pure so it can be tested. */
export function lichessGamesQuery(max: number | null, options: LichessGamesOptions = {}): string {
  const params = new URLSearchParams({
    pgnInJson: 'true',
    opening: 'true',
    evals: 'true',
    accuracy: 'true',
    clocks: 'true',
  });
  const rated = options.rated ?? 'rated';
  if (rated !== 'any') params.set('rated', rated === 'rated' ? 'true' : 'false');
  const perf = Array.isArray(options.perfType) ? options.perfType : options.perfType ? [options.perfType] : [];
  if (perf.length > 0) params.set('perfType', perf.join(','));
  // No max: every game in the window.
  if (max !== null) params.set('max', String(max));
  if (typeof options.since === 'number' && Number.isFinite(options.since)) params.set('since', String(Math.floor(options.since)));
  if (typeof options.until === 'number' && Number.isFinite(options.until)) params.set('until', String(Math.floor(options.until)));
  return params.toString();
}

export async function fetchLichessGames(
  username: string,
  max: number | null = 50,
  options: LichessGamesOptions = {}
): Promise<ImportedGame[]> {
  const token = getSavedLichessToken();
  const extra: Record<string, string> = {
    Accept: 'application/x-ndjson',
  };
  if (token) {
    extra.Authorization = `Bearer ${token}`;
  }
  const headers = lichessRequestHeaders(extra);

  const response = await fetch(
    `${LICHESS_API_BASE}/games/user/${encodeURIComponent(username.trim())}?${lichessGamesQuery(max, options)}`,
    { headers }
  );

  if (response.status === 404) {
    throw new LocalizedError('Lichess user "{name}" was not found.', { name: username });
  }

  if (response.status === 429) {
    throw new LocalizedError('Lichess rate limit exceeded. Please wait a few moments before trying again.');
  }

  if (!response.ok) {
    throw new LocalizedError('Lichess API error: HTTP {status}', { status: response.status });
  }

  const games: ImportedGame[] = [];
  let received = 0;
  const take = (line: string) => {
    if (!line.trim()) return;
    received++;
    try {
      const mapped = mapLichessGame(JSON.parse(line) as Record<string, unknown>);
      if (mapped) games.push(mapped);
    } catch {
      // skip unparseable lines
    }
  };

  // The export streams about 20-30 games a second, so read it as it arrives and report progress.
  const reader = response.body?.getReader();
  if (!reader) {
    for (const line of (await response.text()).split('\n')) take(line);
    return games;
  }
  const decoder = new TextDecoder();
  let buffer = '';
  for (;;) {
    const { value, done } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });
    let nl = buffer.indexOf('\n');
    while (nl >= 0) {
      take(buffer.slice(0, nl));
      buffer = buffer.slice(nl + 1);
      nl = buffer.indexOf('\n');
    }
    options.onProgress?.(received);
  }
  take(buffer + decoder.decode());
  options.onProgress?.(received);

  return games;
}
