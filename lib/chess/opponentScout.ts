import { Chess } from 'chess.js';
import { fetchChessComGames, fetchChessComProfile } from '@/lib/api/chesscom';
import { fetchLichessGames, fetchLichessUser } from '@/lib/api/lichess';
import { STARTING_FEN } from '@/lib/chess/dag';
import { lookupOpeningByFen } from '@/lib/chess/openings';
import type { ImportedGame } from '@/types/chess';
import { normalizeTermination, parsePgnExtras, type Termination } from '@/lib/chess/dossier/pgnExtras';
import {
  applyFilters,
  chessComMonthsFor,
  lichessOptionsFor,
  timeClassOf,
  type ScoutFilters,
} from '@/lib/chess/scoutFilters';

export type OpponentPlatform = 'chesscom' | 'lichess';
export type OpponentCadence = 'all' | 'bullet' | 'blitz' | 'rapid' | 'classical';

export interface SavedOpponent {
  platform: OpponentPlatform;
  username: string;
  cadence: OpponentCadence;
  rating?: number | null;
  lastSyncedAt?: number;
}

export interface OpponentMoveMatch {
  gameId: string;
  ply: number;
}

export interface OpponentIndexedMove {
  san: string;
  uci: string;
  matches: OpponentMoveMatch[];
  results: {
    white: number;
    draws: number;
    black: number;
  };
}

export interface OpponentMoveStep {
  beforeFen: string;
  beforeFen4: string;
  afterFen: string;
  afterFen4: string;
  san: string;
  uci: string;
}

export interface OpponentGameSummary {
  id: string;
  platform: OpponentPlatform;
  side: 'w' | 'b';
  result: 'win' | 'draw' | 'loss';
  rating: number | null;
  otherPlayer: string;
  playedAt: string;
  timeControl: string;
  opening: string | null;
  url: string | null;
  moves: OpponentMoveStep[];
  /** Fields below feed the dossier; optional so older cached samples still load. */
  termination?: Termination;
  otherRating?: number | null;
  /** Seconds left on the mover's clock after each ply. */
  clocks?: number[] | null;
  clockInitial?: number | null;
  clockIncrement?: number | null;
  startedAt?: number | null;
  /** Evaluation after each ply, White's point of view; null entries are unknown. */
  evals?: Array<PlyEval | null> | null;
  /** Platform accuracy of the scouted player, when the platform provides it. */
  accuracy?: number | null;
}

export interface PlyEval {
  cp: number | null;
  mate: number | null;
  /** Best move (UCI) instead of this ply's move, when the source supplies one. */
  best?: string | null;
}

export interface FetchOpponentOptions {
  /** Lichess: number of games to download. With filters: the newest N matching games are kept on both platforms. */
  maxGames?: number;
  /** Chess.com: number of monthly archives to download (ignored when filters are given). */
  months?: number;
  /** Time controls, rated/casual and period; replaces the cadence argument when given. */
  filters?: ScoutFilters;
  /** Clock for the period filter; defaults to Date.now(). */
  now?: number;
}

export interface IndexedOpponentSample {
  opponent: SavedOpponent;
  cadence: OpponentCadence;
  games: OpponentGameSummary[];
  invalidGames: number;
  positions: {
    w: Map<string, Map<string, OpponentIndexedMove>>;
    b: Map<string, Map<string, OpponentIndexedMove>>;
  };
  fetchedAt: number;
  /** The filters the sample was built with, when it was fetched with filters. */
  filters?: ScoutFilters;
}

export interface OpponentMoveStat extends OpponentIndexedMove {
  count: number;
  sharePct: number;
  winPct: number;
  drawPct: number;
  lossPct: number;
}

export interface OpponentProfileSummary {
  total: number;
  results: { win: number; draw: number; loss: number };
  openings: Array<{ name: string; count: number; winRate: number }>;
  ratingPoints: Array<{ at: string; rating: number }>;
}

const SAVED_OPPONENTS_KEY = 'cc_saved_opponents_v1';

export function normalizeFen4(fen: string): string {
  return String(fen || STARTING_FEN).trim().split(/\s+/).slice(0, 4).join(' ');
}

export function opponentKey(o: Pick<SavedOpponent, 'platform' | 'username' | 'cadence'>): string {
  return `${o.platform}:${o.username.trim().toLowerCase()}:${o.cadence}`;
}

export function loadSavedOpponents(): SavedOpponent[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = localStorage.getItem(SAVED_OPPONENTS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (item): item is SavedOpponent =>
        !!item &&
        (item.platform === 'chesscom' || item.platform === 'lichess') &&
        typeof item.username === 'string' &&
        item.username.trim().length > 0
    );
  } catch {
    return [];
  }
}

export function persistSavedOpponent(entry: SavedOpponent): SavedOpponent[] {
  const existing = loadSavedOpponents();
  const key = opponentKey(entry);
  const next = [entry, ...existing.filter((item) => opponentKey(item) !== key)].slice(0, 12);
  if (typeof window !== 'undefined') {
    try {
      localStorage.setItem(SAVED_OPPONENTS_KEY, JSON.stringify(next));
    } catch {}
  }
  return next;
}

export function removeSavedOpponent(entry: Pick<SavedOpponent, 'platform' | 'username' | 'cadence'>): SavedOpponent[] {
  const key = opponentKey(entry);
  const next = loadSavedOpponents().filter((item) => opponentKey(item) !== key);
  if (typeof window !== 'undefined') {
    try {
      localStorage.setItem(SAVED_OPPONENTS_KEY, JSON.stringify(next));
    } catch {}
  }
  return next;
}

function classifyChessComTimeControl(tc: string): OpponentCadence {
  const t = timeClassOf(tc);
  return t === 'daily' ? 'classical' : t;
}

function extractGameUrlFromPgn(pgn: string): string | null {
  const match = pgn.match(/\[(?:Link|Site)\s+"(https?:\/\/(?:www\.chess\.com\/game\/|lichess\.org\/)[^"]+)"\]/i);
  return match ? match[1] : null;
}

function indexSingleImportedGame(
  raw: ImportedGame,
  opponentLower: string
): OpponentGameSummary | null {
  if (!raw.pgn || !raw.pgn.trim()) return null;

  const isWhite = raw.white.trim().toLowerCase() === opponentLower;
  const isBlack = raw.black.trim().toLowerCase() === opponentLower;
  if (!isWhite && !isBlack) return null;

  const side: 'w' | 'b' = isWhite ? 'w' : 'b';
  const result: 'win' | 'draw' | 'loss' =
    raw.result === '1/2-1/2'
      ? 'draw'
      : (raw.result === '1-0' && side === 'w') || (raw.result === '0-1' && side === 'b')
      ? 'win'
      : 'loss';

  const chess = new Chess();
  try {
    chess.loadPgn(raw.pgn);
  } catch {
    return null;
  }

  const history = chess.history({ verbose: true });
  if (history.length === 0) return null;

  const steps: OpponentMoveStep[] = [];
  let detectedOpening: string | null = raw.opening || null;

  for (const mv of history) {
    const uci = `${mv.from}${mv.to}${mv.promotion || ''}`;
    steps.push({
      beforeFen: mv.before,
      beforeFen4: normalizeFen4(mv.before),
      afterFen: mv.after,
      afterFen4: normalizeFen4(mv.after),
      san: mv.san,
      uci,
    });
    if (!detectedOpening) {
      const hit = lookupOpeningByFen(mv.after);
      if (hit) detectedOpening = hit.name;
    }
  }

  const headers = chess.getHeaders();
  const extras = parsePgnExtras(raw.pgn, steps.length);
  const termination = normalizeTermination(raw.termination, raw.pgn, {
    checkmate: chess.isCheckmate(),
    stalemate: chess.isStalemate(),
    insufficient: chess.isInsufficientMaterial(),
    repetition: chess.isThreefoldRepetition(),
  });
  const evals: Array<PlyEval | null> | null =
    Array.isArray(raw.rawAnalysis) && raw.rawAnalysis.length > 0
      ? steps.map((_, i) => {
          const a = raw.rawAnalysis?.[i];
          if (!a) return null;
          const cp = typeof a.eval === 'number' ? a.eval : null;
          const mate = typeof a.mate === 'number' ? a.mate : null;
          if (cp === null && mate === null) return null;
          return typeof a.best === 'string' && a.best ? { cp, mate, best: a.best } : { cp, mate };
        })
      : null;
  const otherRatingRaw = side === 'w' ? raw.blackRating : raw.whiteRating;
  const accuracyRaw = raw.accuracies ? (side === 'w' ? raw.accuracies.white : raw.accuracies.black) : undefined;
  if (!detectedOpening && headers.Opening) {
    detectedOpening = headers.Opening;
  }

  const rating = side === 'w' ? raw.whiteRating : raw.blackRating;
  const otherPlayer = side === 'w' ? raw.black : raw.white;
  const platform: OpponentPlatform = raw.platform === 'lichess' ? 'lichess' : 'chesscom';
  const url =
    extractGameUrlFromPgn(raw.pgn) ||
    (platform === 'lichess' && raw.id ? `https://lichess.org/${raw.id}` : null);

  return {
    id: raw.id || `${raw.date}-${otherPlayer}-${steps.length}`,
    platform,
    side,
    result,
    rating: typeof rating === 'number' && rating > 0 ? rating : null,
    otherPlayer,
    playedAt: raw.date,
    timeControl: raw.timeControl ?? '',
    opening: detectedOpening,
    url,
    moves: steps,
    termination,
    otherRating: typeof otherRatingRaw === 'number' && otherRatingRaw > 0 ? otherRatingRaw : null,
    clocks: extras.clocks,
    clockInitial: extras.clockInitial,
    clockIncrement: extras.clockIncrement,
    startedAt: extras.startedAt,
    evals,
    accuracy: typeof accuracyRaw === 'number' ? accuracyRaw : null,
  };
}

/**
 * Indexes raw PGN games by normalized 4-field FEN position & opponent color.
 */
export function indexOpponentGames(
  games: ImportedGame[],
  opponent: SavedOpponent,
  cadence: OpponentCadence = 'all'
): IndexedOpponentSample {
  const opponentLower = opponent.username.trim().toLowerCase();
  const indexed: OpponentGameSummary[] = [];
  const positions = {
    w: new Map<string, Map<string, OpponentIndexedMove>>(),
    b: new Map<string, Map<string, OpponentIndexedMove>>(),
  };

  let invalidGames = 0;

  for (const raw of games) {
    const tcCategory = classifyChessComTimeControl(raw.timeControl ?? '');
    if (cadence !== 'all' && tcCategory !== cadence) {
      continue;
    }

    const parsed = indexSingleImportedGame(raw, opponentLower);
    if (!parsed) {
      invalidGames++;
      continue;
    }

    indexed.push(parsed);

    const winnerKey: 'white' | 'draws' | 'black' =
      parsed.result === 'draw'
        ? 'draws'
        : parsed.result === 'win'
        ? parsed.side === 'w'
          ? 'white'
          : 'black'
        : parsed.side === 'w'
        ? 'black'
        : 'white';

    const seenPositionsInGame = new Set<string>();

    for (let ply = 0; ply < parsed.moves.length; ply++) {
      const step = parsed.moves[ply];
      const stepTurn: 'w' | 'b' = step.beforeFen.split(' ')[1] === 'b' ? 'b' : 'w';
      if (stepTurn !== parsed.side) continue;

      if (seenPositionsInGame.has(step.beforeFen4)) continue;
      seenPositionsInGame.add(step.beforeFen4);

      let posMap = positions[parsed.side].get(step.beforeFen4);
      if (!posMap) {
        posMap = new Map();
        positions[parsed.side].set(step.beforeFen4, posMap);
      }

      let moveEntry = posMap.get(step.san);
      if (!moveEntry) {
        moveEntry = {
          san: step.san,
          uci: step.uci,
          matches: [],
          results: { white: 0, draws: 0, black: 0 },
        };
        posMap.set(step.san, moveEntry);
      }

      moveEntry.matches.push({ gameId: parsed.id, ply });
      moveEntry.results[winnerKey]++;
    }
  }

  return {
    opponent,
    cadence,
    games: indexed,
    invalidGames,
    positions,
    fetchedAt: Date.now(),
  };
}

/**
 * Fetches live games + profile for a Chess.com or Lichess opponent and indexes every position.
 */
export async function fetchAndIndexOpponent(
  platform: OpponentPlatform,
  username: string,
  cadence: OpponentCadence = 'blitz',
  options: FetchOpponentOptions = {}
): Promise<IndexedOpponentSample> {
  const clean = username.trim();
  if (!clean) {
    throw new Error('Please enter an opponent username.');
  }

  let games: ImportedGame[] = [];
  let latestRating: number | null = null;
  const filters = options.filters;
  const now = options.now ?? Date.now();
  if (filters) cadence = 'all';

  if (platform === 'chesscom') {
    const months = filters ? chessComMonthsFor(filters, now) : Math.min(24, Math.max(1, options.months ?? 3));
    const [rawGames, profile] = await Promise.all([
      fetchChessComGames(clean, months),
      fetchChessComProfile(clean),
    ]);
    games = rawGames;
    const sampleRating = rawGames.find(
      (g) => g.white.toLowerCase() === clean.toLowerCase() || g.black.toLowerCase() === clean.toLowerCase()
    );
    if (sampleRating) {
      const rVal =
        sampleRating.white.toLowerCase() === clean.toLowerCase()
          ? sampleRating.whiteRating
          : sampleRating.blackRating;
      latestRating = typeof rVal === 'number' && rVal > 0 ? rVal : null;
    }
    if (!profile && rawGames.length === 0) {
      throw new Error(`Player "${clean}" not found on Chess.com.`);
    }
  } else {
    const [rawGames, user] = await Promise.all([
      fetchLichessGames(
        clean,
        Math.min(1000, Math.max(10, options.maxGames ?? 60)),
        filters ? lichessOptionsFor(filters, now) : { perfType: cadence === 'all' ? undefined : cadence }
      ),
      fetchLichessUser(clean),
    ]);
    games = rawGames;
    const firstClass = filters?.timeClasses.find((t) => t !== 'daily');
    const perfKey = cadence === 'all' ? firstClass ?? 'blitz' : cadence;
    const perfsMap = user?.perfs as Record<string, { rating?: number } | undefined> | undefined;
    const perfRating = perfsMap?.[perfKey]?.rating;
    if (typeof perfRating === 'number' && perfRating > 0) {
      latestRating = perfRating;
    }
  }

  const savedEntry: SavedOpponent = {
    platform,
    username: clean,
    cadence,
    rating: latestRating,
    lastSyncedAt: Date.now(),
  };

  if (filters) {
    games = applyFilters(games, filters, now);
    if (options.maxGames) games = games.slice(0, options.maxGames);
    return { ...indexOpponentGames(games, savedEntry, 'all'), filters };
  }
  return indexOpponentGames(games, savedEntry, cadence);
}

/**
 * Returns every move an opponent played from the exact 4-field FEN.
 */
export function getOpponentMovesAtFen(
  sample: IndexedOpponentSample | null | undefined,
  fen: string,
  opponentSide: 'w' | 'b'
): OpponentMoveStat[] {
  if (!sample) return [];
  const key = normalizeFen4(fen);
  const posMap = sample.positions[opponentSide].get(key);
  if (!posMap || posMap.size === 0) return [];

  const list = Array.from(posMap.values()).sort(
    (a, b) => b.matches.length - a.matches.length || a.san.localeCompare(b.san)
  );
  const totalCount = Math.max(
    1,
    list.reduce((sum, item) => sum + item.matches.length, 0)
  );

  return list.map((item) => {
    const count = item.matches.length;
    const wins = opponentSide === 'w' ? item.results.white : item.results.black;
    const losses = opponentSide === 'w' ? item.results.black : item.results.white;
    const draws = item.results.draws;
    return {
      ...item,
      count,
      sharePct: (count / totalCount) * 100,
      winPct: (wins / count) * 100,
      drawPct: (draws / count) * 100,
      lossPct: (losses / count) * 100,
    };
  });
}

/**
 * Extracts a continuation line from a game starting at `fen` (used for 1-click "+ Add line").
 */
export function getOpponentContinuationFromFen(
  game: OpponentGameSummary,
  fen: string,
  maxPlies = 10
): Array<{ fromFen: string; toFen: string; san: string; uci: string }> {
  const key = normalizeFen4(fen);
  const startIdx = game.moves.findIndex((m) => m.beforeFen4 === key);
  if (startIdx < 0) return [];

  return game.moves.slice(startIdx, startIdx + maxPlies).map((m) => ({
    fromFen: m.beforeFen,
    toFen: m.afterFen,
    san: m.san,
    uci: m.uci,
  }));
}

/**
 * Summarizes opponent's overall W/D/L, favorite openings, and rating progression for `Profile` tab.
 */
export function summarizeOpponentProfile(
  sample: IndexedOpponentSample,
  opponentSide: 'w' | 'b'
): OpponentProfileSummary {
  const results = { win: 0, draw: 0, loss: 0 };
  const openingMap = new Map<string, { count: number; wins: number }>();
  const ratingPoints: Array<{ at: string; rating: number }> = [];

  let total = 0;
  for (const g of sample.games) {
    if (g.side !== opponentSide) continue;
    total++;
    results[g.result]++;

    const opName = g.opening || 'Other Opening';
    const cur = openingMap.get(opName) ?? { count: 0, wins: 0 };
    cur.count++;
    if (g.result === 'win') cur.wins++;
    openingMap.set(opName, cur);

    if (g.rating !== null) {
      ratingPoints.push({ at: g.playedAt, rating: g.rating });
    }
  }

  const openings = Array.from(openingMap.entries())
    .map(([name, st]) => ({
      name,
      count: st.count,
      winRate: Math.round((st.wins / Math.max(1, st.count)) * 100),
    }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 8);

  ratingPoints.sort((a, b) => a.at.localeCompare(b.at));

  return { total, results, openings, ratingPoints };
}
