'use client';

import { Frown, Meh, Play, RefreshCw, Smile } from 'lucide-react';
import { ChartLineUp } from '@phosphor-icons/react';
import { useI18n } from '@/components/i18n/I18nProvider';
import { ClassificationIcon } from '@/components/icons/MoveClassificationIcons';
import { CLASSIFICATION_META, GRADE_ORDER, type GameReviewResult } from '@/lib/chess/gameReview';
import type { ImportedGame } from '@/types/chess';
import AccuracyRing from './AccuracyRing';
import EvalChart from './EvalChart';

type Side = 'white' | 'black';

/** Win, loss or draw from the user's side. */
function outcome(result: string, user: Side): 'win' | 'loss' | 'draw' | 'other' {
  if (result === '1/2-1/2') return 'draw';
  if (result === '1-0') return user === 'white' ? 'win' : 'loss';
  if (result === '0-1') return user === 'black' ? 'win' : 'loss';
  return 'other';
}

/** The first page of a review: result, both accuracies, the evaluation curve and the grade counts. */
export default function ReviewReport({
  game,
  review,
  userColor,
  currentPly,
  retryCount,
  onOpenPly,
  onStartRetry,
  onInsights,
}: {
  game: ImportedGame;
  review: GameReviewResult;
  userColor: Side;
  currentPly: number;
  retryCount: number;
  onOpenPly: (ply: number) => void;
  onStartRetry: () => void;
  onInsights: () => void;
}) {
  const { t } = useI18n();
  const acc = { white: review.whiteAccuracy, black: review.blackAccuracy };
  const opp: Side = userColor === 'white' ? 'black' : 'white';
  const result = outcome(game.result, userColor);
  const title =
    result === 'win' ? t('You won') : result === 'loss' ? t('You lost') : result === 'draw' ? t('Draw') : t('Game analysed');
  const Face = result === 'win' ? Smile : result === 'loss' ? Frown : Meh;

  const players = [
    { side: 'white' as const, name: game.white, rating: game.whiteRating, dot: 'bg-raised ring-2 ring-fg/20', label: t('White Accuracy') },
    { side: 'black' as const, name: game.black, rating: game.blackRating, dot: 'bg-surface border border-fg/50', label: t('Black Accuracy') },
  ];

  return (
    <div className="mx-auto flex w-full max-w-4xl flex-1 flex-col gap-6 overflow-y-auto p-4 sm:p-6 lg:p-8">
      <div className="flex items-center gap-3.5">
        <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl border border-win/30 bg-win/20 text-win sm:h-16 sm:w-16">
          <Face className="h-8 w-8 sm:h-9 sm:w-9" />
        </div>
        <div className="relative min-w-0 flex-1 rounded-2xl bg-raised px-4 py-3 text-fg shadow-[0_6px_20px_-6px_rgba(0,0,0,0.5)]">
          <div className="absolute top-1/2 -left-1.5 size-3 -translate-y-1/2 rotate-45 bg-raised" />
          <p className="relative text-sm font-extrabold text-fg sm:text-base">{title}</p>
          <p className="relative mt-0.5 text-xs leading-relaxed text-fg-3 sm:text-sm">
            {t('Your accuracy: {you}%. Your opponent’s: {opp}%.', { you: acc[userColor].toFixed(1), opp: acc[opp].toFixed(1) })}
          </p>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-4">
        {players.map((p) => (
          <div
            key={p.side}
            className={`flex flex-col items-center gap-3 rounded-2xl border p-4 text-center transition-colors ${
              userColor === p.side ? 'border-win/40 bg-win/5' : 'border-fg/10 bg-fg/[0.02]'
            }`}
          >
            <div className="flex items-center gap-2">
              <span className={`size-2.5 rounded-full ${p.dot}`} />
              <span className="max-w-[140px] truncate text-xs font-bold text-fg">{p.name}</span>
              {p.rating ? <span className="font-mono text-2xs text-fg-2">({p.rating})</span> : null}
            </div>
            <AccuracyRing accuracy={acc[p.side]} />
            <span className="text-2xs font-semibold text-fg-2">{p.label}</span>
          </div>
        ))}
      </div>

      <div className="flex flex-col gap-2 rounded-2xl border border-fg/10 bg-canvas p-4">
        <div className="flex items-center justify-between px-1 text-xs font-medium text-fg-2">
          <span>{t('Evaluation Timeline')}</span>
          <span className="font-mono text-2xs">{t('Click point to jump to ply')}</span>
        </div>
        <EvalChart moves={review.moves} currentPly={currentPly} onSelectPly={onOpenPly} height={84} />
      </div>

      <div className="overflow-hidden rounded-2xl border border-fg/10 bg-fg/[0.02] p-4">
        <div className="mb-2 grid grid-cols-[1fr_3.5rem_2.5rem_3.5rem] items-center gap-2 border-b border-fg/10 px-2 pb-2 text-xs font-semibold text-fg-2">
          <span>{t('Classification')}</span>
          <span className="text-center">{t('White')}</span>
          <span className="text-center">{t('Icon')}</span>
          <span className="text-center">{t('Black')}</span>
        </div>
        <div className="flex flex-col gap-1.5">
          {GRADE_ORDER.map((grade) => {
            const meta = CLASSIFICATION_META[grade];
            const counts = [review.counts.white[grade] || 0, review.counts.black[grade] || 0];
            if (!counts[0] && !counts[1]) return null;
            const count = (n: number) => (
              <span className="text-center font-mono text-sm font-bold" style={{ color: n ? meta.dotColor : 'var(--fg-3)' }}>
                {n}
              </span>
            );
            return (
              <div
                key={grade}
                className="grid grid-cols-[1fr_3.5rem_2.5rem_3.5rem] items-center gap-2 rounded-lg px-2 py-1.5 text-xs transition-colors hover:bg-fg/[0.04]"
              >
                <span className="font-semibold text-fg">{t(meta.label)}</span>
                {count(counts[0])}
                <div className="flex items-center justify-center">
                  <ClassificationIcon classification={grade} size={24} />
                </div>
                {count(counts[1])}
              </div>
            );
          })}
        </div>
      </div>

      <div className="flex flex-col gap-2.5 pt-2">
        <button
          type="button"
          onClick={() => onOpenPly(1)}
          className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-win py-3.5 text-sm font-extrabold text-on-ink transition-transform active:scale-[0.98]"
        >
          <Play className="h-4 w-4 fill-current" />
          <span>{t('Start Review')}</span>
        </button>
        <div className="grid grid-cols-2 gap-2.5">
          <button
            type="button"
            onClick={onStartRetry}
            disabled={retryCount === 0}
            className="flex cursor-pointer items-center justify-center gap-2 rounded-xl border border-fg/15 bg-fg/5 py-3 text-xs font-bold text-fg transition-colors hover:bg-fg/10 disabled:pointer-events-none disabled:opacity-30 sm:text-sm"
          >
            <RefreshCw className="h-4 w-4 text-ink" />
            <span>{t('Retry mistakes ({n})', { n: retryCount })}</span>
          </button>
          <button
            type="button"
            onClick={onInsights}
            className="flex cursor-pointer items-center justify-center gap-2 rounded-xl border border-fg/15 bg-fg/5 py-3 text-xs font-bold text-fg transition-colors hover:bg-fg/10 sm:text-sm"
          >
            <ChartLineUp className="h-4 w-4 text-win" weight="bold" />
            <span>{t('Insights')}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
