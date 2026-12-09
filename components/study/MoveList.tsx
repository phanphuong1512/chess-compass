'use client';

import { useI18n } from '@/components/i18n/I18nProvider';
import { useCallback } from 'react';
import type { RepertoireEdge } from '@/types/chess';
import {
  CaretDoubleLeft,
  CaretLeft,
  CaretRight,
  CaretDoubleRight,
} from '@phosphor-icons/react';

interface MoveListProps {
  moves: RepertoireEdge[];
  currentMoveIndex: number;
  onSelectMove: (index: number) => void;
  onNavigateFirst?: () => void;
  onNavigatePrev?: () => void;
  onNavigateNext?: () => void;
  onNavigateLast?: () => void;
}

export default function MoveList({
  moves,
  currentMoveIndex,
  onSelectMove,
  onNavigateFirst,
  onNavigatePrev,
  onNavigateNext,
  onNavigateLast,
}: MoveListProps) {
  const { t } = useI18n();
  // Group moves into pairs (white, black)
  const movePairs = useCallback(() => {
    const pairs: Array<{ number: number; white?: RepertoireEdge; black?: RepertoireEdge; whiteIdx: number; blackIdx: number }> = [];
    
    for (let i = 0; i < moves.length; i += 2) {
      pairs.push({
        number: Math.floor(i / 2) + 1,
        white: moves[i],
        black: moves[i + 1],
        whiteIdx: i,
        blackIdx: i + 1,
      });
    }
    return pairs;
  }, [moves]);

  return (
    <div className="flex flex-col gap-1">
      {/* Navigation controls */}
      <div className="flex items-center justify-center gap-1.5 border-b border-fg/10 pb-2 mb-2">
        <button
          type="button"
          onClick={onNavigateFirst}
          className="flex h-8 w-9 items-center justify-center rounded-lg bg-fg/5 text-fg transition-colors hover:bg-fg/10 hover:text-fg cursor-pointer active:scale-95"
          aria-label={t('First move')}
          title={t('First move')}
        >
          <CaretDoubleLeft size={16} weight="bold" />
        </button>
        <button
          type="button"
          onClick={onNavigatePrev}
          className="flex h-8 w-9 items-center justify-center rounded-lg bg-fg/5 text-fg transition-colors hover:bg-fg/10 hover:text-fg cursor-pointer active:scale-95"
          aria-label={t('Previous move')}
          title={t('Previous move')}
        >
          <CaretLeft size={16} weight="bold" />
        </button>
        <button
          type="button"
          onClick={onNavigateNext}
          className="flex h-8 w-9 items-center justify-center rounded-lg bg-fg/5 text-fg transition-colors hover:bg-fg/10 hover:text-fg cursor-pointer active:scale-95"
          aria-label={t('Next move')}
          title={t('Next move')}
        >
          <CaretRight size={16} weight="bold" />
        </button>
        <button
          type="button"
          onClick={onNavigateLast}
          className="flex h-8 w-9 items-center justify-center rounded-lg bg-fg/5 text-fg transition-colors hover:bg-fg/10 hover:text-fg cursor-pointer active:scale-95"
          aria-label={t('Last move')}
          title={t('Last move')}
        >
          <CaretDoubleRight size={16} weight="bold" />
        </button>
      </div>

      {/* Move list */}
      <div className="max-h-[400px] overflow-y-auto pr-1 font-mono text-sm">
        {moves.length === 0 ? (
          <p className="text-center text-fg-3 italic py-4">{t('No moves yet. Play a move on the board.')}</p>
        ) : (
          movePairs().map((pair) => (
            <div key={pair.number} className="flex items-center gap-0.5 mb-0.5">
              <span className="w-8 flex-shrink-0 text-right text-fg-3 text-xs pr-1">
                {pair.number}.
              </span>
              {pair.white && (
                <button
                  type="button"
                  onClick={() => onSelectMove(pair.whiteIdx)}
                  className={`flex-1 rounded px-1.5 py-0.5 text-left transition-colors ${
                    currentMoveIndex === pair.whiteIdx
                      ? 'bg-win/20 text-win font-bold'
                      : 'text-fg hover:bg-fg/5'
                  }`}
                >
                  {pair.white.san}
                  {pair.white.annotation?.nag && (
                    <span className="ml-0.5 text-ink">{pair.white.annotation.nag}</span>
                  )}
                </button>
              )}
              {pair.black && (
                <button
                  type="button"
                  onClick={() => onSelectMove(pair.blackIdx)}
                  className={`flex-1 rounded px-1.5 py-0.5 text-left transition-colors ${
                    currentMoveIndex === pair.blackIdx
                      ? 'bg-win/20 text-win font-bold'
                      : 'text-fg hover:bg-fg/5'
                  }`}
                >
                  {pair.black.san}
                  {pair.black.annotation?.nag && (
                    <span className="ml-0.5 text-ink">{pair.black.annotation.nag}</span>
                  )}
                </button>
              )}
            </div>
          ))
        )}
      </div>
    </div>
  );
}
