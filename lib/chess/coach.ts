import { Chess } from 'chess.js';
import { englishT, type Translator } from '@/lib/i18n';
import { isErrorGrade, type MoveReviewItem } from '@/lib/chess/gameReview';
import { moverWinPercent } from '@/lib/chess/moveGrading';
import { materialWonBy, moveIdeas, passedFen, whyMoveFails } from '@/lib/chess/moveIdeas';
import type { PositionEngineEval } from '@/lib/chess/stockfish';

/*
 * The coach's answers about a position. Words come from the board (moveIdeas) and lines from the engine, so every
 * move shown is legal and every claim can be checked. `evaluate` is passed in: Stockfish in the app, a stub in tests.
 */

export type Evaluate = (fen: string) => Promise<Pick<PositionEngineEval, 'scoreCp' | 'mate' | 'topLines'>>;

export interface LineMove {
  san: string;
  uci: string;
  fenBefore: string;
  fenAfter: string;
}

export interface Answer {
  /** Sentences, in the UI language. */
  text: string[];
  line: LineMove[];
}

const LINE_PLIES = 6;
/** Loss of winning chances (points of 100) under which two moves count as equally good. */
const SAME = 2;
/** Gain from a free move that makes it a threat: in winning chances, or in centipawns once the game is already decided. */
const THREAT = 8;
const THREAT_CP = 150;

/** An engine line as moves; stops at the first move that is not legal. */
export function lineFrom(fen: string, pv: readonly string[], plies = LINE_PLIES): LineMove[] {
  const out: LineMove[] = [];
  let chess: Chess;
  try {
    chess = new Chess(fen);
    for (const uci of pv.slice(0, plies)) {
      const m = chess.move({ from: uci.slice(0, 2), to: uci.slice(2, 4), promotion: uci[4] });
      out.push({ san: m.san, uci: m.lan, fenBefore: m.before, fenAfter: m.after });
    }
  } catch {
    // Keep what was legal.
  }
  return out;
}

const turnOf = (fen: string): 'white' | 'black' => (fen.split(' ')[1] === 'b' ? 'black' : 'white');
const winFor = (e: { scoreCp: number; mate?: number | null }, side: 'white' | 'black') => moverWinPercent(e.scoreCp, e.mate, side);
const bestLine = (fen: string, e: Pick<PositionEngineEval, 'topLines'>, plies?: number) => {
  const top = e.topLines?.[0];
  return lineFrom(fen, top?.pvUci?.length ? top.pvUci : top?.moveUci ? [top.moveUci] : [], plies);
};

/** The ply (1-based) after which the game had turned (a review counts its moves from 0): the error that lost the most winning chances, when it lost enough. */
export function turningPoint(moves: readonly MoveReviewItem[]): number | null {
  let worst: MoveReviewItem | null = null;
  const drop = (m: MoveReviewItem) => (m.winProbBefore ?? 0) - (m.winProbAfter ?? 0);
  for (const m of moves) if (isErrorGrade(m.classification) && (!worst || drop(m) > drop(worst))) worst = m;
  return worst && drop(worst) >= 10 ? worst.ply + 1 : null;
}

/** What a mistake did wrong and what the better move does instead. */
export function explainMistake(m: Pick<MoveReviewItem, 'fenBefore' | 'from' | 'to' | 'san' | 'bestMove'>, playedUci: string, t: Translator = englishT): { wrong: string | null; better: string[] } {
  const best = m.bestMove;
  if (!best) return { wrong: null, better: [] };
  const bestUci = bestUciOf(m);
  return { wrong: whyMoveFails(m.fenBefore, playedUci, bestUci, t), better: moveIdeas(m.fenBefore, bestUci, t) };
}

/** The stored best move with its promotion piece, which the review keeps only in the SAN. */
export function bestUciOf(m: Pick<MoveReviewItem, 'bestMove'>): string {
  const b = m.bestMove;
  return b ? `${b.from}${b.to}${b.san.match(/=([QRBN])/)?.[1].toLowerCase() ?? ''}` : '';
}

/** "What does this threaten?": what the side that just moved would play if the other side passed. */
export async function askThreat(fen: string, evaluate: Evaluate, t: Translator = englishT): Promise<Answer> {
  const now = new Chess(fen);
  if (now.isGameOver()) return { text: [t('The game is over in this position.')], line: [] };
  if (now.inCheck()) {
    const e = await evaluate(fen);
    return { text: [t('It is check: the king must be answered before anything else. The best reply comes first below.')], line: bestLine(fen, e, 3) };
  }
  const free = passedFen(fen);
  if (!free) return { text: [t('There is no direct threat. It is a quiet move.')], line: [] };
  const side = turnOf(free);
  const [e, base] = await Promise.all([evaluate(free), evaluate(fen)]);
  const line = bestLine(free, e, 3);
  const first = line[0];
  const mate = e.mate !== null && e.mate !== undefined && (side === 'white' ? e.mate > 0 : e.mate < 0);
  if (!first) return { text: [t('There is no direct threat. It is a quiet move.')], line: [] };
  if (mate) return { text: [t('It threatens {move}, with checkmate to follow.', { move: first.san })], line };
  const gain = winFor(e, side) - winFor(base, side);
  const gainCp = (e.scoreCp - base.scoreCp) * (side === 'white' ? 1 : -1);
  // A free move is always worth something; only a clear gain, or material, is a threat.
  if (gain < THREAT && gainCp < THREAT_CP && materialWonBy(free, first.uci) < 2) {
    return { text: [t('There is no direct threat. Given another move, {move} would be the follow-up.', { move: first.san }), ...moveIdeas(free, first.uci, t).slice(0, 1)], line };
  }
  return { text: [t('It threatens {move}.', { move: first.san }), ...moveIdeas(free, first.uci, t)], line };
}

/** "What is the plan?": the next moves of `side` in the engine's line, each with its point. */
export async function askPlan(fen: string, side: 'white' | 'black', evaluate: Evaluate, t: Translator = englishT): Promise<Answer> {
  if (new Chess(fen).isGameOver()) return { text: [t('The game is over in this position.')], line: [] };
  const line = bestLine(fen, await evaluate(fen), 8);
  const own = line.filter((m) => turnOf(m.fenBefore) === side).slice(0, 3);
  if (!own.length) return { text: [t('The engine gave no line here.')], line };
  const steps = own.map((m) => {
    const idea = moveIdeas(m.fenBefore, m.uci, t)[0];
    return idea ? `${m.san}: ${idea}` : m.san;
  });
  return {
    text: [side === 'white' ? t('White’s next steps, if both sides play the best moves:') : t('Black’s next steps, if both sides play the best moves:'), ...steps],
    line,
  };
}

/** "What if I play this instead?": the move against the best one, and the reply that decides. */
export async function askMove(fen: string, uci: string, evaluate: Evaluate, t: Translator = englishT): Promise<Answer & { loss: number }> {
  const chess = new Chess(fen);
  const side = turnOf(fen);
  const move = chess.move({ from: uci.slice(0, 2), to: uci.slice(2, 4), promotion: uci[4] });
  const [before, after] = await Promise.all([evaluate(fen), evaluate(chess.fen())]);
  const best = before.topLines?.[0];
  const wBefore = winFor(before, side);
  const wAfter = winFor(after, side);
  const loss = best?.moveUci === move.lan ? 0 : Math.max(0, wBefore - wAfter);
  const pct = { move: move.san, n: Math.round(wAfter), best: best?.moveSan ?? '' };
  const text: string[] = [];
  if (chess.isCheckmate()) text.push(t('{move} is checkmate.', pct));
  else if (loss < SAME) text.push(t('{move} is as good as it gets: about {n}% winning chances.', pct));
  else if (loss < 10) text.push(t('{move} is playable, but {best} is better. Winning chances are about {n}%.', pct));
  else text.push(t('{move} is a mistake: winning chances fall from {from}% to {n}%. {best} was best.', { ...pct, from: Math.round(wBefore) }));
  const why = loss >= SAME && best?.moveUci ? whyMoveFails(fen, move.lan, best.moveUci, t) : null;
  if (why) text.push(why);
  else text.push(...moveIdeas(fen, move.lan, t).slice(0, 1));
  const line = bestLine(chess.fen(), after, 4);
  return { text, line, loss };
}
