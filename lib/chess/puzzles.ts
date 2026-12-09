import { englishT, tk, type Translator } from '@/lib/i18n';
import { Chess } from 'chess.js';

/**
 * Lichess puzzles as Lichess serves them. `game.pgn` ends with the opponent's move that sets
 * the puzzle up; `puzzle.solution` starts with the solver's first move and then alternates
 * solver / opponent. Every solver move must be found; on the last move any mate is accepted,
 * as on Lichess.
 */
export interface Puzzle {
  id: string;
  /** Position the solver faces. */
  fen: string;
  /** The opponent's move that led to it, for the board highlight. */
  lastMove: { from: string; to: string } | null;
  orientation: 'white' | 'black';
  rating: number;
  plays: number;
  themes: string[];
  /** UCI moves: solver, opponent, solver, ... */
  solution: string[];
  gameUrl: string;
}

interface LichessPuzzleResponse {
  game?: { id?: string; pgn?: string };
  puzzle?: { id?: string; rating?: number; plays?: number; solution?: string[]; themes?: string[] };
}

const UCI = /^[a-h][1-8][a-h][1-8][qrbn]?$/;

export function parseLichessPuzzle(raw: unknown): Puzzle | null {
  const data = raw as LichessPuzzleResponse;
  const pgn = data?.game?.pgn;
  const p = data?.puzzle;
  if (typeof pgn !== 'string' || !p?.id || !Array.isArray(p.solution) || p.solution.length === 0) return null;
  if (!p.solution.every((m) => typeof m === 'string' && UCI.test(m))) return null;

  const chess = new Chess();
  try {
    // The puzzle API sends bare SAN moves without move numbers.
    for (const san of pgn.trim().split(/\s+/)) {
      if (/^\d+\./.test(san)) continue;
      chess.move(san);
    }
  } catch {
    return null;
  }
  const history = chess.history({ verbose: true });
  const last = history[history.length - 1];
  const fen = chess.fen();

  // The whole solution must be legal from here, or the puzzle is unusable.
  const check = new Chess(fen);
  for (const uci of p.solution) {
    try {
      check.move({ from: uci.slice(0, 2), to: uci.slice(2, 4), promotion: uci[4] });
    } catch {
      return null;
    }
  }

  return {
    id: p.id,
    fen,
    lastMove: last ? { from: last.from, to: last.to } : null,
    orientation: chess.turn() === 'w' ? 'white' : 'black',
    rating: Number(p.rating) || 0,
    plays: Number(p.plays) || 0,
    themes: Array.isArray(p.themes) ? p.themes.filter((t) => typeof t === 'string') : [],
    solution: p.solution,
    gameUrl: data.game?.id ? `https://lichess.org/${data.game.id}` : 'https://lichess.org/training',
  };
}

export type PuzzleStep =
  | { kind: 'wrong' }
  | { kind: 'continue'; reply: string; next: number }
  | { kind: 'solved' };

/**
 * Checks the solver's move at solution index `at` (always even). Returns the opponent's reply
 * to play next, 'solved' after the last move, or 'wrong'.
 */
export function checkPuzzleMove(puzzle: Puzzle, fenBefore: string, at: number, uci: string): PuzzleStep {
  const expected = puzzle.solution[at];
  if (!expected) return { kind: 'wrong' };
  const isLast = at >= puzzle.solution.length - 1;
  let ok = uci === expected;
  if (!ok && isLast) {
    // Any checkmate on the final move is a solution.
    const c = new Chess(fenBefore);
    try {
      c.move({ from: uci.slice(0, 2), to: uci.slice(2, 4), promotion: uci[4] });
      ok = c.isCheckmate();
    } catch {
      ok = false;
    }
  }
  if (!ok) return { kind: 'wrong' };
  if (isLast) return { kind: 'solved' };
  return { kind: 'continue', reply: puzzle.solution[at + 1], next: at + 2 };
}

/** "mateIn2" -> "Mate in 2", "advancedPawn" -> "Advanced pawn". */
/** English names of Lichess puzzle themes (i18n keys). */
const THEME_LABELS: Record<string, string> = {
  advancedPawn: tk('Advanced pawn'),
  advantage: tk('Advantage'),
  anastasiaMate: tk('Anastasia’s mate'),
  arabianMate: tk('Arabian mate'),
  attackingF2F7: tk('Attacking f2 or f7'),
  attraction: tk('Attraction'),
  backRankMate: tk('Back rank mate'),
  bishopEndgame: tk('Bishop endgame'),
  bodenMate: tk('Boden’s mate'),
  capturingDefender: tk('Capture the defender'),
  castling: tk('Castling'),
  clearance: tk('Clearance'),
  crushing: tk('Crushing'),
  defensiveMove: tk('Defensive move'),
  deflection: tk('Deflection'),
  discoveredAttack: tk('Discovered attack'),
  doubleBishopMate: tk('Double bishop mate'),
  doubleCheck: tk('Double check'),
  dovetailMate: tk('Dovetail mate'),
  enPassant: tk('En passant'),
  endgame: tk('Endgame'),
  equality: tk('Equality'),
  exposedKing: tk('Exposed king'),
  fork: tk('Fork'),
  hangingPiece: tk('Hanging piece'),
  hookMate: tk('Hook mate'),
  interference: tk('Interference'),
  intermezzo: tk('Intermezzo'),
  kingsideAttack: tk('Kingside attack'),
  knightEndgame: tk('Knight endgame'),
  long: tk('Long puzzle'),
  master: tk('Master games'),
  masterVsMaster: tk('Master vs master games'),
  mate: tk('Checkmate'),
  mateIn1: tk('Mate in 1'),
  mateIn2: tk('Mate in 2'),
  mateIn3: tk('Mate in 3'),
  mateIn4: tk('Mate in 4'),
  mateIn5: tk('Mate in 5 or more'),
  middlegame: tk('Middlegame'),
  oneMove: tk('One-move puzzle'),
  opening: tk('Opening'),
  pawnEndgame: tk('Pawn endgame'),
  pin: tk('Pin'),
  promotion: tk('Promotion'),
  queenEndgame: tk('Queen endgame'),
  queenRookEndgame: tk('Queen and rook endgame'),
  queensideAttack: tk('Queenside attack'),
  quietMove: tk('Quiet move'),
  rookEndgame: tk('Rook endgame'),
  sacrifice: tk('Sacrifice'),
  short: tk('Short puzzle'),
  skewer: tk('Skewer'),
  smotheredMate: tk('Smothered mate'),
  superGM: tk('Super GM games'),
  trappedPiece: tk('Trapped piece'),
  underPromotion: tk('Underpromotion'),
  veryLong: tk('Very long puzzle'),
  xRayAttack: tk('X-ray attack'),
  zugzwang: tk('Zugzwang'),
};

/** Readable theme name, translated when a translator is given. */
export function themeLabel(theme: string, t: Translator = englishT): string {
  const known = THEME_LABELS[theme];
  if (known) return t(known);
  const spaced = theme.replace(/([a-z])([A-Z0-9])/g, '$1 $2').replace(/_/g, ' ').toLowerCase();
  return spaced.charAt(0).toUpperCase() + spaced.slice(1);
}
