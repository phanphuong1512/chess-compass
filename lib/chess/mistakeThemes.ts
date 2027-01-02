import { Chess, type Square } from 'chess.js';
import { tk } from '@/lib/i18n';
import { classifyEndgame, type Phase } from '@/lib/chess/dossier/facts';
import { materialWonBy, punishmentOf } from '@/lib/chess/moveIdeas';

/*
 * What kind of mistake a move was, read from the board. One classification for the coach, Mistake review and the
 * skill profile, so "Hanging piece" means the same everywhere. The first theme that fits wins, most concrete first.
 */

export type ThemeId = 'missed-mate' | 'back-rank' | 'allowed-mate' | 'hanging' | 'missed-win' | 'rook-endgame' | 'pawn-endgame' | 'endgame' | 'king' | 'opening' | 'quiet';

export interface Theme {
  label: string;
  /** What to remember for the next game. */
  principle: string;
}

export const THEMES: Readonly<Record<ThemeId, Theme>> = {
  'missed-mate': { label: tk('Missed checkmate'), principle: tk('Before anything else, look at every check: one of them may be mate.') },
  'back-rank': { label: tk('Back-rank mate'), principle: tk('Give the king an escape square before the heavy pieces leave the back rank.') },
  'allowed-mate': { label: tk('Mate allowed'), principle: tk('Before you move, ask which checks your opponent will have afterwards.') },
  hanging: { label: tk('Hanging piece'), principle: tk('Before you let go of the piece, count attackers and defenders of everything you own.') },
  'missed-win': { label: tk('Missed win of material'), principle: tk('Look at checks, captures and threats first, yours and then theirs.') },
  'rook-endgame': { label: tk('Rook endings'), principle: tk('In rook endings keep the rook active: behind passed pawns, and cutting off the king.') },
  'pawn-endgame': { label: tk('Pawn endings'), principle: tk('In pawn endings count moves to the end: king activity and the opposition decide.') },
  endgame: { label: tk('Endgame technique'), principle: tk('In the endgame bring the king to the centre first, then push passed pawns.') },
  king: { label: tk('Weakened king'), principle: tk('Pawns in front of your king do not move back: push them only with a concrete reason.') },
  opening: { label: tk('Opening choices'), principle: tk('In the opening develop, castle and fight for the centre before starting an attack.') },
  quiet: { label: tk('Quiet plans'), principle: tk('With nothing forced on the board, improve your worst-placed piece.') },
};

export const THEME_IDS = Object.keys(THEMES) as ThemeId[];

export function themeOf(m: { fenBefore: string; playedUci: string; bestUci: string | null; phase: Phase }): ThemeId {
  const { fenBefore, playedUci, bestUci, phase } = m;
  let board: Chess;
  try {
    board = new Chess(fenBefore);
  } catch {
    return 'quiet';
  }
  const mover = board.turn();
  if (bestUci) {
    try {
      const best = new Chess(fenBefore);
      best.move({ from: bestUci.slice(0, 2), to: bestUci.slice(2, 4), promotion: bestUci[4] });
      if (best.isCheckmate()) return 'missed-mate';
    } catch {}
  }
  const punished = punishmentOf(fenBefore, playedUci, bestUci);
  if (punished?.mate) {
    const home = mover === 'w' ? '1' : '8';
    const king = board.findPiece({ type: 'k', color: mover })[0];
    const to = punished.reply.match(/([a-h][1-8])(=.)?#$/)?.[1];
    return king?.[1] === home && to?.[1] === home && /^[QR]|=[QR]/.test(punished.reply) ? 'back-rank' : 'allowed-mate';
  }
  // A pawn is not "a piece left hanging".
  if ((punished?.lost?.gain ?? 0) >= 2) return 'hanging';
  if (bestUci && materialWonBy(fenBefore, bestUci) >= 2) return 'missed-win';
  if (phase === 'endgame') {
    const type = classifyEndgame(fenBefore);
    return type === 'rook' ? 'rook-endgame' : type === 'pawn' ? 'pawn-endgame' : 'endgame';
  }
  const from = playedUci.slice(0, 2) as Square;
  const king = board.findPiece({ type: 'k', color: mover })[0];
  const castled = king && king[1] === (mover === 'w' ? '1' : '8') && !'de'.includes(king[0]);
  if (castled && board.get(from)?.type === 'p' && Math.abs(from.charCodeAt(0) - king.charCodeAt(0)) <= 1) return 'king';
  return phase === 'opening' ? 'opening' : 'quiet';
}
