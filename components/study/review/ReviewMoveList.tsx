'use client';

import { useEffect, useRef } from 'react';
import { useI18n } from '@/components/i18n/I18nProvider';
import { ClassificationIcon } from '@/components/icons/MoveClassificationIcons';
import type { MoveReviewItem } from '@/lib/chess/gameReview';

function MoveCell({ move, ply, active, onSelect }: { move?: MoveReviewItem; ply: number; active: boolean; onSelect: (ply: number) => void }) {
  const { t } = useI18n();
  const ref = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (active) ref.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }, [active]);
  if (!move) return <span />;
  return (
    <button
      ref={ref}
      type="button"
      onClick={() => onSelect(ply)}
      className={`flex cursor-pointer items-center justify-between rounded-md px-2 py-1 transition-colors ${
        active ? 'bg-win font-bold text-on-ink' : 'text-fg hover:bg-fg/5'
      }`}
    >
      <span className="flex items-center gap-1.5 truncate">
        <ClassificationIcon classification={move.classification} size={15} />
        <span>{move.san}</span>
      </span>
      <span className="flex items-center gap-1">
        {move.isDeviation && (
          <span className="text-2xs text-loss" title={t('Repertoire deviation (expected {move})', { move: move.expectedRepertoireSan ?? '' })}>
            ●
          </span>
        )}
        {move.isTransposition && (
          <span className="text-2xs text-ink" title={t('Transposed into repertoire')}>
            ⇄
          </span>
        )}
      </span>
    </button>
  );
}

/** The game's moves in numbered pairs, each with its grade; the current one is highlighted. */
export default function ReviewMoveList({
  moves,
  currentPly,
  onSelect,
}: {
  moves: MoveReviewItem[];
  currentPly: number;
  onSelect: (ply: number) => void;
}) {
  const rows = Math.ceil(moves.length / 2);
  return (
    <div className="flex-1 divide-y divide-fg/[0.03] overflow-y-auto p-2">
      {Array.from({ length: rows }, (_, i) => (
        <div key={i} className="grid grid-cols-[2.5rem_1fr_1fr] items-center gap-1.5 rounded-lg px-2 py-1 font-mono text-xs hover:bg-fg/[0.02]">
          <span className="font-semibold text-fg-3">{i + 1}.</span>
          {[2 * i + 1, 2 * i + 2].map((ply) => (
            <MoveCell key={ply} move={moves[ply - 1]} ply={ply} active={currentPly === ply} onSelect={onSelect} />
          ))}
        </div>
      ))}
    </div>
  );
}
