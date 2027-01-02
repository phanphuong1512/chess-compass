import { LocalizedError, tk } from '@/lib/i18n';
import { Chess } from 'chess.js';
import { fetchChessComGames, fetchChessComProfile } from '@/lib/api/chesscom';
import { fetchLichessGames, fetchLichessUser } from '@/lib/api/lichess';
import { STARTING_FEN } from '@/lib/chess/dag';
import { lookupOpeningByFen } from '@/lib/chess/openings';
import type { ImportedGame } from '@/types/chess';
import { normalizeTermination, parsePgnExtras, type Termination } from '@/lib/chess/dossier/pgnExtras';
import {
  applyFilters,
  filterWindow,
  gameMatchesFilters,
  lichessOptionsFor,
  timeClassOf,
  type ScoutFilters,
  type TimeClass,
} from '@/lib/chess/scoutFilters';

export type OpponentPlatform = 'chesscom' | 'lichess';
export type OpponentCadence = 'all' | 'bullet' | 'blitz' | 'rapid' | 'classical';

export interface SavedOpponent {
  platform: OpponentPlatform;
  username: string;
  cadence: OpponentCadence;
  rating?: number | null;
  lastSyncedAt?: number;
  /** 'pgn': the games came from a PGN file, not from the platform; it cannot be re-downloaded. */
  source?: 'pgn';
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
  /** Rating after the game, when the PGN states the change (Lichess). */
  ratingAfter?: number | null;
  /** Whether the game was rated; null when unknown. */
  rated?: boolean | null;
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
  /** The platform's own judgement of this ply's move (Lichess analysis), when given. */
  judgment?: 'inaccuracy' | 'mistake' | 'blunder' | null;
}

/** Safety cap for "every game in the period": enough for years of play, small enough for a browser. */
export const SCOUT_MAX_GAMES = 5000;

export interface FetchOpponentOptions {
  /**
   * Lichess: number of games to download. With filters: the newest N matching games are kept on
   * both platforms; null means every game in the period, up to SCOUT_MAX_GAMES.
   */
  maxGames?: number | null;
  /** Games downloaded so far, for a progress line. */
  onProgress?: (games: number) => void;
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
  /** The game limit the sample was fetched with, when it was reached: older games were left out. */
  limitReached?: number;
  /**
   * The accounts whose games were combined, when there is more than one. `opponent` then
   * describes the group (names joined, platform of the first account).
   */
  accounts?: SavedOpponent[];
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

/** Plies searched for the deepest opening name when the platform gives none. */
const OPENING_NAME_PLIES = 30;

/** "https://www.chess.com/openings/Sicilian-Defense-Najdorf-Variation-6.Be3" → "Sicilian Defense Najdorf Variation". */
export function openingFromEcoUrl(url: string): string | null {
  const slug = url.split('/openings/')[1];
  if (!slug) return null;
  const words = decodeURIComponent(slug)
    .split('-')
    .filter((w) => w && !/^\d/.test(w) && !/^\.{3}/.test(w));
  const name = words.join(' ').trim();
  return name || null;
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
  // An unfinished or unknown result ('*') is not a loss: such games are left out.
  if (raw.result !== '1-0' && raw.result !== '0-1' && raw.result !== '1/2-1/2') return null;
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

  // Keep finished 0-move games (such as agreed draws or immediate forfeits) in the sample;
  // they naturally contribute no moves to the opening tree.
  const history = chess.history({ verbose: true });

  const steps: OpponentMoveStep[] = [];
  // The platform's name when it gives one (Lichess); otherwise the deepest named position in the first 30 plies.
  let detectedOpening: string | null = raw.opening || null;
  let deepestOpening: string | null = null;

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
    if (!detectedOpening && steps.length <= OPENING_NAME_PLIES) {
      const hit = lookupOpeningByFen(mv.after);
      if (hit) deepestOpening = hit.name;
    }
  }
  if (!detectedOpening) detectedOpening = deepestOpening;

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
          const out: PlyEval = { cp, mate };
          if (typeof a.best === 'string' && a.best) out.best = a.best;
          const j = a.judgment?.name?.toLowerCase();
          out.judgment = j === 'inaccuracy' || j === 'mistake' || j === 'blunder' ? j : null;
          return out;
        })
      : null;
  const otherRatingRaw = side === 'w' ? raw.blackRating : raw.whiteRating;
  const accuracyRaw = raw.accuracies ? (side === 'w' ? raw.accuracies.white : raw.accuracies.black) : undefined;
  if (!detectedOpening && headers.Opening) {
    detectedOpening = headers.Opening;
  }
  if (!detectedOpening && headers.ECOUrl) {
    detectedOpening = openingFromEcoUrl(headers.ECOUrl);
  }

  const rating = side === 'w' ? raw.whiteRating : raw.blackRating;
  const diffHeader = side === 'w' ? headers.WhiteRatingDiff : headers.BlackRatingDiff;
  const ratingDiff = diffHeader !== undefined && /^[+-]?\d+$/.test(diffHeader.trim()) ? Number(diffHeader) : null;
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
    ratingAfter: typeof rating === 'number' && rating > 0 && ratingDiff !== null ? rating + ratingDiff : null,
    rated: typeof raw.rated === 'boolean' ? raw.rated : null,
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

/** One game seen from the side that was played, whatever the names in it. */
export function summariseGame(raw: ImportedGame, side: 'white' | 'black'): OpponentGameSummary | null {
  return indexSingleImportedGame(raw, raw[side].trim().toLowerCase());
}

/**
 * Indexes raw PGN games by normalized 4-field FEN position & opponent color.
 */
/** Adds one indexed game's moves (the scouted side only, once per position) to a position index. */
export function addGameToPositions(
  positions: IndexedOpponentSample['positions'],
  parsed: OpponentGameSummary
): void {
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

    addGameToPositions(positions, parsed);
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

const playsIn = (g: ImportedGame, lower: string) =>
  g.white.trim().toLowerCase() === lower || g.black.trim().toLowerCase() === lower;

/** The time class the player has the most games in, or null without games. */
export function mainTimeClass(games: ImportedGame[], username: string): TimeClass | null {
  const lower = username.trim().toLowerCase();
  const counts = new Map<TimeClass, number>();
  for (const g of games) {
    if (!playsIn(g, lower)) continue;
    const c = timeClassOf(g.timeControl);
    counts.set(c, (counts.get(c) ?? 0) + 1);
  }
  let best: TimeClass | null = null;
  for (const [c, n] of counts) if (best === null || n > (counts.get(best) ?? 0)) best = c;
  return best;
}

/**
 * The player's most recent rating in one time class (any class when omitted), from the newest rated game,
 * else the newest game. `games` may be in any order.
 */
export function latestRatingOf(games: ImportedGame[], username: string, timeClass?: TimeClass): number | null {
  const lower = username.trim().toLowerCase();
  const mine = games
    .filter((g) => playsIn(g, lower) && (!timeClass || timeClassOf(g.timeControl) === timeClass))
    .map((g) => {
      const white = g.white.trim().toLowerCase() === lower;
      const r = white ? g.whiteRating : g.blackRating;
      return { g, rating: typeof r === 'number' && r > 0 ? r : null };
    })
    .filter((x) => x.rating !== null)
    .sort((a, b) => (b.g.date < a.g.date ? -1 : b.g.date > a.g.date ? 1 : 0));
  const pick = mine.find((x) => x.g.rated !== false) ?? mine[0];
  return pick ? pick.rating : null;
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
    throw new LocalizedError('Please enter an opponent username.');
  }

  let games: ImportedGame[] = [];
  let latestRating: number | null = null;
  const filters = options.filters;
  const now = options.now ?? Date.now();
  if (filters) cadence = 'all';

  let lichessPerfs: Record<string, { rating?: number } | undefined> | undefined;
  let rawCount = 0;
  const progress = (n: number) => {
    rawCount = n;
    options.onProgress?.(n);
  };
  const limit = filters ? (options.maxGames === null || options.maxGames === undefined ? SCOUT_MAX_GAMES : options.maxGames) : null;
  if (platform === 'chesscom') {
    const months = Math.min(24, Math.max(1, options.months ?? 3));
    const window = filters ? filterWindow(filters, now) : null;
    const [rawGames, profile] = await Promise.all([
      fetchChessComGames(
        clean,
        months,
        filters && window
          ? {
              since: window.since,
              until: window.until,
              accept: (g) => gameMatchesFilters(g, filters, now),
              max: limit ?? undefined,
              onProgress: progress,
            }
          : { onProgress: progress }
      ),
      fetchChessComProfile(clean),
    ]);
    games = rawGames;
    if (!profile && rawGames.length === 0) {
      throw new LocalizedError('Player "{name}" not found on Chess.com.', { name: clean });
    }
  } else {
    const [rawGames, user] = await Promise.all([
      fetchLichessGames(
        clean,
        filters ? limit : Math.min(1000, Math.max(10, options.maxGames ?? 60)),
        filters
          ? { ...lichessOptionsFor(filters, now), onProgress: progress }
          : { perfType: cadence === 'all' ? undefined : cadence, onProgress: progress }
      ),
      fetchLichessUser(clean),
    ]);
    games = rawGames;
    lichessPerfs = user?.perfs as Record<string, { rating?: number } | undefined> | undefined;
  }

  let limitReached: number | undefined;
  if (filters) {
    games = applyFilters(games, filters, now);
    if (limit !== null) {
      // Lichess counts the limit before dropping unfinished and variant games, so either check shows a cut.
      if (rawCount >= limit || games.length >= limit) limitReached = limit;
      games = games.slice(0, limit);
    }
  }
  const mainClass = mainTimeClass(games, clean) ?? (cadence === 'all' ? 'blitz' : cadence);
  if (platform === 'lichess') {
    const perfRating = lichessPerfs?.[mainClass === 'daily' ? 'correspondence' : mainClass]?.rating;
    latestRating = typeof perfRating === 'number' && perfRating > 0 ? perfRating : latestRatingOf(games, clean, mainClass);
  } else {
    latestRating = latestRatingOf(games, clean, mainClass);
  }

  const savedEntry: SavedOpponent = {
    platform,
    username: clean,
    cadence,
    rating: latestRating,
    lastSyncedAt: Date.now(),
  };

  if (filters) return { ...indexOpponentGames(games, savedEntry, 'all'), filters, limitReached };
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

    const opName = g.opening || tk('Other Opening');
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
