import { englishT, type Translator } from '@/lib/i18n';
import type { MoveReviewItem } from '@/lib/chess/gameReview';

type CommentInput = Pick<MoveReviewItem, 'san' | 'classification' | 'evalAfterCp' | 'bestMove'>;

/** White-point-of-view evaluation as "+1.25", "-0.40", "#3", "-#2" or "#" (mate on the board). */
export function formatEval(cp: number): string {
  if (Math.abs(cp) >= 25000) {
    const n = Math.max(0, Math.round((30000 - Math.abs(cp)) / 100));
    if (n === 0) return '#';
    return `${cp < 0 ? '-' : ''}#${n}`;
  }
  const pawns = (cp / 100).toFixed(2);
  return cp > 0 ? `+${pawns}` : pawns;
}

/**
 * The one-line verdict and the explanation shown for a reviewed move. Built from the stored
 * engine facts at render time, so it follows the UI language and says nothing the engine
 * did not find.
 */
export function moveComment(m: CommentInput, t: Translator = englishT): { comment: string; explanation: string } {
  const san = m.san;
  const evalText = t('Evaluation after the move: {eval}.', { eval: formatEval(m.evalAfterCp) });
  const best = m.bestMove && m.bestMove.san !== san ? m.bestMove.san : null;
  const preferred = (key: string) => (best ? `${t(key, { best })} ${evalText}` : evalText);

  switch (m.classification) {
    case 'book':
      return { comment: t('{san} is a book move.', { san }), explanation: t('The position is in the opening book.') };
    case 'brilliant':
      return {
        comment: t('{san} is brilliant: a sound piece sacrifice.', { san }),
        explanation: `${t('The piece left en prise cannot be taken safely, according to Stockfish.')} ${evalText}`,
      };
    case 'great':
      return {
        comment: t('{san} is a great move.', { san }),
        explanation: `${t('Stockfish’s top move, clearly stronger than any alternative.')} ${evalText}`,
      };
    case 'best':
      return { comment: t('{san} is the engine’s top move.', { san }), explanation: evalText };
    case 'forced':
      return { comment: t('{san} is the only legal move.', { san }), explanation: t('No other move was possible.') };
    case 'excellent':
      return { comment: t('{san} is an excellent move, almost as strong as the engine’s choice.', { san }), explanation: preferred('Stockfish slightly preferred {best}.') };
    case 'good':
      return { comment: t('{san} is a good move.', { san }), explanation: preferred('Stockfish preferred {best}.') };
    case 'inaccuracy':
      return { comment: t('{san} is an inaccuracy.', { san }), explanation: preferred('Stockfish preferred {best}.') };
    case 'mistake':
      return { comment: t('{san} is a mistake.', { san }), explanation: preferred('{best} was clearly stronger.') };
    case 'miss':
      return {
        comment: t('{san} misses a chance.', { san }),
        explanation: best
          ? `${t('{best} would have punished the opponent’s previous error.', { best })} ${evalText}`
          : `${t('The opponent’s previous error goes unpunished.')} ${evalText}`,
      };
    case 'blunder':
      return { comment: t('{san} is a blunder.', { san }), explanation: preferred('{best} was needed to stay in the game.') };
  }
}
