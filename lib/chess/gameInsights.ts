import { Chess } from 'chess.js';
import type { ImportedGame } from '@/types/chess';
import type {
  GameInsightsData,
  GameResultBadge,
  GameReviewResult,
  MoveReviewItem,
  PhaseData,
  PhaseMoment,
} from './gameReview';
import { detectGamePhases, isErrorGrade } from './gameReview';
import { accuracyFromWinDrop, cpToWinPercent } from './moveGrading';
import { normalizeTermination, parseClockComments } from './dossier/pgnExtras';


const round1 = (x: number) => Math.round(x * 10) / 10;
const mean = (xs: number[]) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : null);

/** Drop in the mover's win percent caused by the move (the review's own figures when it kept them). */
function winDrop(m: MoveReviewItem): number {
  const sign = m.turn === 'white' ? 1 : -1;
  const before = m.winProbBefore ?? cpToWinPercent(sign * m.evalBeforeCp);
  const after = m.winProbAfter ?? cpToWinPercent(sign * m.evalAfterCp);
  return Math.max(0, before - after);
}

function moment(m: MoveReviewItem): PhaseMoment {
  return {
    ply: m.ply + 1,
    moveNum: m.moveNumber,
    san: m.san,
    classification: m.classification,
    winDrop: round1(winDrop(m)),
    bestSan: m.bestMove?.san ?? null,
  };
}

/** Accuracy of each side and the user's errors over plies first..last (1-based, inclusive). */
function phase(moves: MoveReviewItem[], first: number, last: number, user: 'white' | 'black'): PhaseData | null {
  const end = Math.min(last, moves.length);
  if (first > end) return null;
  const inside = moves.filter((m) => m.ply + 1 >= first && m.ply + 1 <= end);
  if (!inside.length) return null;
  const acc = { white: [] as number[], black: [] as number[] };
  for (const m of inside) acc[m.turn].push(m.moveAccuracy ?? accuracyFromWinDrop(winDrop(m)));
  const avg = (xs: number[]) => {
    const v = mean(xs);
    return v === null ? null : round1(v);
  };
  return {
    startPly: first,
    endPly: end,
    whiteAccuracy: avg(acc.white),
    blackAccuracy: avg(acc.black),
    userErrors: inside.filter((m) => m.turn === user && isErrorGrade(m.classification)).map(moment),
  };
}

/**
 * The insights page of a reviewed game: accuracy per phase (Lichess's game divider), the user's
 * costliest error, their longest think, average centipawn loss and average time per move.
 */
export function computeGameInsights(
  game: ImportedGame,
  review: GameReviewResult,
  userColor: 'white' | 'black'
): GameInsightsData {
  const moves = review.moves;
  const total = moves.length;

  const lastBookPly = moves.reduce((n, m) => (m.classification === 'book' ? Math.max(n, m.ply + 1) : n), 0);

  const { middlegameStartPly: mg, endgameStartPly: eg } = detectGamePhases(review.positions);
  const mgStart = mg ?? total + 1;
  const egStart = eg ?? total + 1;

  // The user's worst error, if it cost at least 5% win chance.
  let costliestMove: PhaseMoment | null = null;
  for (const m of moves) {
    if (m.turn !== userColor || !isErrorGrade(m.classification)) continue;
    const at = moment(m);
    if (at.winDrop >= 5 && (!costliestMove || at.winDrop > costliestMove.winDrop)) costliestMove = at;
  }

  // Time per move from the clock comments: a side's clock before minus after its move.
  const clocks = parseClockComments(game.pgn || '');
  const spent = { white: [] as number[], black: [] as number[] };
  let longestThink: GameInsightsData['longestThink'] = null;
  if (clocks.length >= 4) {
    for (let i = 2; i < Math.min(clocks.length, total); i++) {
      const m = moves[i];
      const secs = Math.max(0, clocks[i - 2] - clocks[i]);
      spent[m.turn].push(secs);
      if (m.turn === userColor && secs >= 3 && (!longestThink || secs > longestThink.timeSeconds)) {
        longestThink = { ply: m.ply + 1, moveNum: m.moveNumber, san: m.san, timeSeconds: Math.round(secs) };
      }
    }
  }
  const avgTime = (xs: number[]) => {
    const v = mean(xs);
    return v === null ? null : Math.round(v);
  };

  // Average centipawn loss outside the book, each move capped at 1000.
  const acpl = (side: 'white' | 'black') => {
    const v = mean(
      moves.filter((m) => m.turn === side && m.classification !== 'book').map((m) => Math.min(1000, Math.max(0, m.centipawnLoss)))
    );
    return v === null ? null : Math.round(v);
  };

  const rating = (r: number | undefined) => (r && r > 0 ? r : null);

  return {
    openingName: game.opening || null,
    openingEco: (game as { eco?: string }).eco || game.pgn?.match(/\[ECO\s+"([^"]+)"\]/)?.[1] || null,
    lastBookPly,
    phases: {
      opening: phase(moves, 1, mgStart - 1, userColor),
      middlegame: mg !== null ? phase(moves, mgStart, egStart - 1, userColor) : null,
      endgame: eg !== null ? phase(moves, egStart, total, userColor) : null,
    },
    costliestMove,
    longestThink,
    whiteRating: rating(game.whiteRating),
    blackRating: rating(game.blackRating),
    whiteAcpl: acpl('white'),
    blackAcpl: acpl('black'),
    whiteAvgMoveTime: avgTime(spent.white),
    blackAvgMoveTime: avgTime(spent.black),
  };
}

/**
 * Marks on both kings once the game is over: a crown for the winner; for the loser a mate sign,
 * a clock when they lost on time, or a flag (resignation, abandonment); ½ on both for a draw.
 */
export function getGameResultBadges(
  finalFen: string,
  result?: string,
  pgn = '',
  termination?: string
): GameResultBadge[] {
  let board: Chess;
  try {
    board = new Chess(finalFen);
  } catch {
    return [];
  }
  const [white] = board.findPiece({ type: 'k', color: 'w' });
  const [black] = board.findPiece({ type: 'k', color: 'b' });
  if (!white || !black) return [];

  if (result === '1/2-1/2') {
    return [
      { square: white, color: '#64748b', glyph: '½' },
      { square: black, color: '#64748b', glyph: '½' },
    ];
  }
  if (result !== '1-0' && result !== '0-1') return [];

  const [winner, loser] = result === '1-0' ? [white, black] : [black, white];
  const reason = termination ?? pgn.match(/\[Termination\s+"([^"]*)"\]/)?.[1];
  const how = normalizeTermination(reason, pgn, {
    checkmate: board.isCheckmate(),
    stalemate: false,
    insufficient: false,
    repetition: false,
  });
  const onTime = how === 'timeout' || /\bon time\b|time forfeit/i.test(reason ?? '');

  const loserBadge: GameResultBadge =
    how === 'checkmate'
      ? { square: loser, color: '#c81e3a', glyph: '#' }
      : onTime
        ? { square: loser, color: '#64748b', icon: 'clock', glyph: '⏱' }
        : { square: loser, color: '#64748b', icon: 'flag', glyph: '⚑' };

  return [{ square: winner, color: '#15803d', icon: 'crown', glyph: '♛' }, loserBadge];
}

/** One of the user's errors to replay: the position before it, what was played and what was best. */
export interface RetryItem {
  ply: number;
  moveNumber: number;
  fenBefore: string;
  playedSan: string;
  playedUci: string;
  bestSan: string;
  bestUci: string;
  classification: MoveReviewItem['classification'];
  turn: 'white' | 'black';
}

/** The user's errors that have a different best move, in game order. */
export function mistakesToRetry(review: GameReviewResult, userColor: 'white' | 'black'): RetryItem[] {
  return review.moves.flatMap((m) => {
    if (m.turn !== userColor || !isErrorGrade(m.classification) || !m.bestMove) return [];
    const playedUci = `${m.from}${m.to}`;
    const bestUci = `${m.bestMove.from}${m.bestMove.to}`;
    if (playedUci === bestUci) return [];
    return [{ ply: m.ply, moveNumber: m.moveNumber, fenBefore: m.fenBefore, playedSan: m.san, playedUci, bestSan: m.bestMove.san, bestUci, classification: m.classification, turn: userColor }];
  });
}
