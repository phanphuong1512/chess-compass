import { validateFen } from 'chess.js';

/** Piece letter as in FEN: uppercase white, lowercase black. */
export type PieceChar = 'K' | 'Q' | 'R' | 'B' | 'N' | 'P' | 'k' | 'q' | 'r' | 'b' | 'n' | 'p';
/** 64 squares, a8 first, then b8 … h1 (FEN reading order). */
export type EditorBoard = (PieceChar | null)[];

export interface EditorPosition {
  board: EditorBoard;
  turn: 'w' | 'b';
  castling: { K: boolean; Q: boolean; k: boolean; q: boolean };
  /** En passant target square, e.g. "e3", or null. */
  ep: string | null;
}

const PIECES = new Set('KQRBNPkqrbnp');
const FILES = 'abcdefgh';

export const squareName = (index: number) => `${FILES[index % 8]}${8 - Math.floor(index / 8)}`;
export const squareIndex = (sq: string) => (8 - Number(sq[1])) * 8 + FILES.indexOf(sq[0]);

export function placementToBoard(placement: string): EditorBoard | null {
  const rows = placement.split('/');
  if (rows.length !== 8) return null;
  const board: EditorBoard = [];
  for (const row of rows) {
    let n = 0;
    for (const ch of row) {
      if (/[1-8]/.test(ch)) {
        for (let i = 0; i < Number(ch); i++) board.push(null);
        n += Number(ch);
      } else if (PIECES.has(ch)) {
        board.push(ch as PieceChar);
        n += 1;
      } else return null;
    }
    if (n !== 8) return null;
  }
  return board;
}

export function boardToPlacement(board: EditorBoard): string {
  const rows: string[] = [];
  for (let r = 0; r < 8; r++) {
    let row = '';
    let empty = 0;
    for (let f = 0; f < 8; f++) {
      const p = board[r * 8 + f];
      if (!p) empty++;
      else {
        if (empty) row += empty;
        empty = 0;
        row += p;
      }
    }
    if (empty) row += empty;
    rows.push(row);
  }
  return rows.join('/');
}

/** Castling rights the pieces allow: king and rook still on their home squares. */
export function castlingAllowed(board: EditorBoard): EditorPosition['castling'] {
  const at = (sq: string) => board[squareIndex(sq)];
  return {
    K: at('e1') === 'K' && at('h1') === 'R',
    Q: at('e1') === 'K' && at('a1') === 'R',
    k: at('e8') === 'k' && at('h8') === 'r',
    q: at('e8') === 'k' && at('a8') === 'r',
  };
}

/** Squares a pawn of the side that just moved could have skipped with a double step. */
export function epCandidates(board: EditorBoard, turn: 'w' | 'b'): string[] {
  const out: string[] = [];
  for (let f = 0; f < 8; f++) {
    const file = FILES[f];
    // White to move: black just played …x7–x5, so the target is x6.
    const [pawnSq, emptyA, emptyB, pawn, target] =
      turn === 'w' ? [`${file}5`, `${file}6`, `${file}7`, 'p', `${file}6`] : [`${file}4`, `${file}3`, `${file}2`, 'P', `${file}3`];
    if (board[squareIndex(pawnSq)] === pawn && !board[squareIndex(emptyA)] && !board[squareIndex(emptyB)]) out.push(target);
  }
  return out;
}

export function positionToFen(pos: EditorPosition, halfmove = 0, fullmove = 1): string {
  const allowed = castlingAllowed(pos.board);
  const c = (['K', 'Q', 'k', 'q'] as const).filter((k) => pos.castling[k] && allowed[k]).join('') || '-';
  const ep = pos.ep && epCandidates(pos.board, pos.turn).includes(pos.ep) ? pos.ep : '-';
  return `${boardToPlacement(pos.board)} ${pos.turn} ${c} ${ep} ${halfmove} ${fullmove}`;
}

export function fenToPosition(fen: string): EditorPosition | null {
  const parts = fen.trim().split(/\s+/);
  const board = placementToBoard(parts[0] ?? '');
  if (!board) return null;
  const turn = parts[1] === 'b' ? 'b' : 'w';
  const cs = parts[2] ?? '-';
  const ep = parts[3] && /^[a-h][36]$/.test(parts[3]) ? parts[3] : null;
  return { board, turn, castling: { K: cs.includes('K'), Q: cs.includes('Q'), k: cs.includes('k'), q: cs.includes('q') }, ep };
}

/** Why the position cannot be played, or null when it is legal. */
export function positionProblem(fen: string): string | null {
  const pos = fenToPosition(fen);
  if (!pos) return 'Invalid FEN';
  const count = (p: PieceChar) => pos.board.filter((x) => x === p).length;
  if (count('K') !== 1 || count('k') !== 1) return 'Each side needs exactly one king';
  for (let i = 0; i < 8; i++) {
    const back = [pos.board[i], pos.board[56 + i]];
    if (back.some((p) => p === 'P' || p === 'p')) return 'Pawns cannot stand on the first or last rank';
  }
  const v = validateFen(fen);
  if (!v.ok) return 'Illegal position';
  return null;
}
