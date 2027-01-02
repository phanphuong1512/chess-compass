import type { ImportedGame } from '@/types/chess';
import { db } from '@/lib/db';
import { getGameReviewKey, type GameReviewResult } from '@/lib/chess/gameReview';
import { summariseGame, type OpponentGameSummary, type PlyEval } from '@/lib/chess/opponentScout';
import { hasEvals } from '@/lib/chess/mistakes';

/** Games read for the profile: the newest ones that have evaluations. shortcut: reading a PGN takes ~50 ms; cache summaries if people want more. */
export const PROFILE_GAMES = 60;
/** Newest games without evaluations, offered for analysis on this device. */
export const SCAN_BATCH = 10;

/** Evaluations of a stored game review, one per ply. */
export function evalsOfReview(review: Pick<GameReviewResult, 'moves'>): Array<PlyEval | null> {
  return review.moves.map((m) => ({
    cp: m.evalAfterCp,
    mate: null,
    best: m.bestMove ? `${m.bestMove.from}${m.bestMove.to}${m.bestMove.san.match(/=([QRBN])/)?.[1].toLowerCase() ?? ''}` : null,
  }));
}

/** The user's stored games with the evaluations this device has for them: platform analysis, game reviews, local scans. */
export async function loadMyGames(
  list: Array<{ game: ImportedGame; color: 'white' | 'black' }>,
  signal: AbortSignal
): Promise<{ analysed: OpponentGameSummary[]; waiting: OpponentGameSummary[]; waitingTotal: number } | null> {
  const newest = [...list].sort((a, b) => b.game.date.localeCompare(a.game.date));
  const reviewKeys = new Map(newest.map((g) => [getGameReviewKey(g.game), g.game.id]));
  const [reviewed, scanned] = await Promise.all([
    db.gameReviews.where('id').anyOf([...reviewKeys.keys()]).toArray().catch(() => []),
    db.gameEvals.where('id').anyOf(newest.map((g) => g.game.id)).toArray().catch(() => []),
  ]);
  const evals = new Map<string, Array<PlyEval | null>>(scanned.map((s) => [s.id, s.evals]));
  for (const r of reviewed) evals.set(reviewKeys.get(r.id)!, evalsOfReview(r.result as GameReviewResult));

  const analysed: OpponentGameSummary[] = [];
  const waiting: OpponentGameSummary[] = [];
  let waitingTotal = 0;
  for (const { game, color } of newest) {
    const own = evals.get(game.id);
    const ready = Boolean(own || game.rawAnalysis?.length);
    if (!ready) waitingTotal++;
    if (ready ? analysed.length >= PROFILE_GAMES : waiting.length >= SCAN_BATCH) continue;
    // Each game takes a while to read; the page stays usable in between.
    await new Promise((r) => setTimeout(r));
    if (signal.aborted) return null;
    const summary = summariseGame(game, color);
    if (!summary || summary.moves.length < 10) continue;
    if (own) summary.evals = own;
    (hasEvals(summary) ? analysed : waiting).push(summary);
  }
  return { analysed, waiting, waitingTotal };
}
