import { Chess } from 'chess.js';
import type { ChessColor, ImportedGame } from '@/types/chess';
import { STARTING_FEN } from './dag';
import { lookupOpeningByMoveHistory } from './openings';

export const LEGACY_SEED_REPERTOIRE_IDS = new Set([
  'rep_vienna',
  'rep_white_e4',
  'rep_black_sicilian',
]);

export function isLegacySeedRepertoire(id: string): boolean {
  return LEGACY_SEED_REPERTOIRE_IDS.has(id);
}

export function shouldShowOnboarding(params: {
  initialLoadDone: boolean;
  dismissed: boolean;
  repertoireCount: number;
  isAuthenticated?: boolean;
  /** Signed-in user: false until they finish or skip onboarding (stored on the server); null = unknown. */
  accountOnboarded?: boolean | null;
}): boolean {
  if (!params.initialLoadDone || params.dismissed) return false;
  // A signed-in user sees it once, on their first sign-in, whatever device they use.
  if (params.isAuthenticated) return params.accountOnboarded === false;
  return params.repertoireCount === 0;
}

/**
 * Returns the per-account localStorage key tracking whether onboarding was dismissed.
 */
export function getOnboardingStorageKey(userId?: string | null): string {
  return userId ? `cc_onboarding_done:${userId}` : 'cc_onboarding_done:guest';
}

/**
 * Returns a stable cache owner identifier so IndexedDB is wiped whenever the user switches accounts.
 */
export function getStudyCacheOwnerKey(userId?: string | null): string {
  return userId ? `user:${userId}` : 'guest';
}

export interface OpeningInsightBucket {
  key: string;
  eco: string;
  name: string;
  color: ChessColor;
  games: number;
  wins: number;
  draws: number;
  losses: number;
  scorePct: number;
  sampleMoves: string;
}

export interface OnboardingInsightsSummary {
  totalGames: number;
  wins: number;
  draws: number;
  losses: number;
  scorePct: number;
  weakestOpenings: OpeningInsightBucket[];
  strongestOpenings: OpeningInsightBucket[];
}

function getPlayerOutcome(
  game: ImportedGame,
  usernameSet: Set<string>
): { color: ChessColor; outcome: 'win' | 'draw' | 'loss' } {
  const color: ChessColor = usernameSet.has(game.white.toLowerCase()) ? 'white' : 'black';
  if (game.result === '1/2-1/2') return { color, outcome: 'draw' };
  const whiteWon = game.result === '1-0';
  const playerWon = (color === 'white' && whiteWon) || (color === 'black' && !whiteWon);
  return { color, outcome: playerWon ? 'win' : 'loss' };
}

function openingFamilyName(fullName: string): string {
  const colonIdx = fullName.indexOf(':');
  return colonIdx > 0 ? fullName.slice(0, colonIdx).trim() : fullName.trim();
}

/**
 * Computes fast opening insights from a player's imported public games
 * using the 3,865-line ECO encyclopedia to surface weak openings to train first.
 */
export function summarizeOpeningInsights(
  games: ImportedGame[],
  playerUsernames: string[]
): OnboardingInsightsSummary {
  if (!games || games.length === 0) {
    return {
      totalGames: 0,
      wins: 0,
      draws: 0,
      losses: 0,
      scorePct: 0,
      weakestOpenings: [],
      strongestOpenings: [],
    };
  }

  const usernameSet = new Set(
    playerUsernames.map((u) => u.trim().toLowerCase()).filter(Boolean)
  );

  let totalWins = 0;
  let totalDraws = 0;
  let totalLosses = 0;

  const buckets = new Map<
    string,
    {
      eco: string;
      name: string;
      color: ChessColor;
      games: number;
      wins: number;
      draws: number;
      losses: number;
      sampleMoves: string;
    }
  >();

  for (const game of games) {
    const { color, outcome } = getPlayerOutcome(game, usernameSet);
    if (outcome === 'win') totalWins++;
    else if (outcome === 'draw') totalDraws++;
    else totalLosses++;

    let eco = 'A00';
    let name = 'Unclassified Opening';
    let sampleMoves = '';

    if (game.pgn && game.pgn.trim()) {
      try {
        const chess = new Chess();
        chess.loadPgn(game.pgn);
        const history = chess.history();
        const walk = new Chess();
        const fens: string[] = [STARTING_FEN];
        const limit = Math.min(history.length, 16);
        for (let i = 0; i < limit; i++) {
          walk.move(history[i]);
          fens.push(walk.fen());
        }
        const detected = lookupOpeningByMoveHistory(fens);
        if (detected) {
          eco = detected.eco;
          name = openingFamilyName(detected.name);
        }
        sampleMoves = history.slice(0, 12).join(' ');
      } catch {
        // Fallback to unclassified if PGN fails to parse
      }
    }

    const key = `${color}:${name}`;
    const existing = buckets.get(key);
    if (existing) {
      existing.games++;
      if (outcome === 'win') existing.wins++;
      else if (outcome === 'draw') existing.draws++;
      else existing.losses++;
      if (!existing.sampleMoves && sampleMoves) existing.sampleMoves = sampleMoves;
    } else {
      buckets.set(key, {
        eco,
        name,
        color,
        games: 1,
        wins: outcome === 'win' ? 1 : 0,
        draws: outcome === 'draw' ? 1 : 0,
        losses: outcome === 'loss' ? 1 : 0,
        sampleMoves,
      });
    }
  }

  const allBuckets: OpeningInsightBucket[] = Array.from(buckets.entries()).map(
    ([key, b]) => ({
      key,
      eco: b.eco,
      name: b.name,
      color: b.color,
      games: b.games,
      wins: b.wins,
      draws: b.draws,
      losses: b.losses,
      scorePct: Math.round(((b.wins + b.draws * 0.5) / b.games) * 100),
      sampleMoves: b.sampleMoves,
    })
  );

  const minSample = games.length >= 10 ? 2 : 1;
  const meaningful = allBuckets.filter((b) => b.games >= minSample);
  const pool = meaningful.length > 0 ? meaningful : allBuckets;

  // An opening costs points only below an even score; the ones that cost the most come first.
  const pointsLost = (b: OpeningInsightBucket) => b.losses + b.draws * 0.5;
  const weakestOpenings = [...pool]
    .filter((b) => b.scorePct < 50)
    .sort((a, b) => pointsLost(b) - pointsLost(a) || a.scorePct - b.scorePct)
    .slice(0, 5);

  const strongestOpenings = [...pool]
    .filter((b) => b.wins > 0)
    .sort((a, b) => b.scorePct - a.scorePct || b.games - a.games)
    .slice(0, 3);

  const totalGames = games.length;
  const scorePct = Math.round(((totalWins + totalDraws * 0.5) / totalGames) * 100);

  return {
    totalGames,
    wins: totalWins,
    draws: totalDraws,
    losses: totalLosses,
    scorePct,
    weakestOpenings,
    strongestOpenings,
  };
}
