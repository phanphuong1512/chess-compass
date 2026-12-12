'use client';

import { BookOpen, Cpu, Lightbulb } from 'lucide-react';
import { useI18n } from '@/components/i18n/I18nProvider';
import { ClassificationIcon } from '@/components/icons/MoveClassificationIcons';
import { CLASSIFICATION_META, isErrorGrade, type MoveReviewItem } from '@/lib/chess/gameReview';
import { moveComment } from '@/lib/chess/moveComment';

/**
 * What the current move was: its grade and comment, the better move after an error, whether it
 * followed the repertoire, and the engine's explanation.
 */
export default function MovePanel({
  move,
  evalLabel,
  showBestMove,
  onToggleBestMove,
  explanationOpen,
  onToggleExplanation,
  onTrain,
}: {
  move: MoveReviewItem | undefined;
  evalLabel: string;
  showBestMove: boolean;
  onToggleBestMove: () => void;
  explanationOpen: boolean;
  onToggleExplanation: () => void;
  /** Add the position before a repertoire deviation to training. */
  onTrain?: (fenBefore: string) => void;
}) {
  const { t } = useI18n();
  if (!move) {
    return (
      <div className="shrink-0 border-b border-fg/[0.08] bg-surface p-3.5">
        <p className="py-3 text-center text-xs text-fg-2">
          {t('Starting position. Use arrow keys or play moves on the board to explore variations.')}
        </p>
      </div>
    );
  }
  const note = moveComment(move, t);
  const better = move.bestMove && move.bestMove.san !== move.san && isErrorGrade(move.classification) ? move.bestMove.san : null;
  const number = `${Math.ceil(move.ply / 2)}.${move.ply % 2 === 1 ? '' : '..'}`;

  return (
    <div className="flex shrink-0 flex-col gap-2.5 border-b border-fg/[0.08] bg-surface p-3.5">
      <div className="flex items-center gap-3">
        <ClassificationIcon classification={move.classification} size={34} />
        <div className="relative min-w-0 flex-1 rounded-2xl bg-raised px-3.5 py-2.5 text-fg shadow-[0_6px_20px_-6px_rgba(0,0,0,0.45)]">
          <div className="absolute top-1/2 -left-1.5 size-3 -translate-y-1/2 rotate-45 bg-raised" />
          <div className="relative flex items-center justify-between gap-2">
            <span className="truncate text-xs font-extrabold text-fg sm:text-sm">
              {number} {move.san} · {t(CLASSIFICATION_META[move.classification]?.label ?? '')}
            </span>
            <span className="shrink-0 rounded-md bg-fg/10 px-1.5 py-0.5 font-mono text-2xs font-bold text-fg">{evalLabel}</span>
          </div>
          <p className="relative mt-1 text-xs leading-snug text-fg-3">
            {note?.comment}
            {better && <span className="ml-1 font-bold text-win">{t('Best was {move}.', { move: better })}</span>}
          </p>
        </div>
      </div>

      {move.isRepertoireMove && (
        <div className="flex items-center gap-2 rounded-xl border border-win/30 bg-win/10 px-3 py-1.5 text-xs font-semibold text-win">
          <BookOpen className="h-3.5 w-3.5 shrink-0" />
          <span>{t('Matches your opening repertoire preparation')}</span>
        </div>
      )}
      {move.isDeviation && (
        <div className="flex items-center justify-between gap-2 rounded-xl border border-loss/30 bg-loss/10 px-3 py-2 text-xs">
          <div className="flex items-center gap-2 text-loss">
            <span className="size-2 shrink-0 rounded-full bg-loss" />
            <span>
              {t('Repertoire deviation: your prepared move was')} <strong className="font-mono text-fg">{move.expectedRepertoireSan}</strong>
            </span>
          </div>
          {onTrain && (
            <button
              type="button"
              onClick={() => onTrain(move.fenBefore)}
              className="shrink-0 cursor-pointer rounded-lg border border-loss/40 bg-loss/20 px-2 py-1 text-2xs font-bold text-loss transition-colors hover:bg-loss/30"
            >
              {t('Train')}
            </button>
          )}
        </div>
      )}

      <div className="flex items-center justify-between gap-2 pt-0.5">
        <button
          type="button"
          onClick={onToggleExplanation}
          className="flex cursor-pointer items-center gap-1.5 font-mono text-2xs font-bold text-fg-2 transition-colors hover:text-fg"
        >
          <Cpu className="h-3.5 w-3.5 text-win" />
          <span>{t('SF 19 NNUE')}</span>
          <span className="rounded bg-fg/10 px-1.5 text-2xs text-win">{evalLabel}</span>
        </button>
        {move.bestMove && (
          <button
            type="button"
            onClick={onToggleBestMove}
            className={`flex cursor-pointer items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-bold transition ${
              showBestMove ? 'bg-win text-on-ink' : 'border border-fg/10 bg-fg/5 text-win hover:bg-fg/10'
            }`}
          >
            <Lightbulb className="h-3.5 w-3.5" />
            <span>{t('Best: {move}', { move: move.bestMove.san })}</span>
          </button>
        )}
      </div>

      {explanationOpen && note?.explanation && (
        <div className="rounded-xl border border-fg/[0.06] bg-fg/[0.03] p-2.5 font-sans text-xs leading-relaxed text-fg-2">{note.explanation}</div>
      )}
    </div>
  );
}
