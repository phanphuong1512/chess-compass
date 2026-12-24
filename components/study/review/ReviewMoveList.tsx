'use client';

import { useEffect, useRef } from 'react';
import { Clock } from 'lucide-react';
import { useI18n } from '@/components/i18n/I18nProvider';
import { ClassificationIcon } from '@/components/icons/MoveClassificationIcons';
import type { MoveReviewItem } from '@/lib/chess/gameReview';

function formatEvalShort(cp: number | undefined): string {
  if (cp === undefined || !Number.isFinite(cp)) return '';
  if (Math.abs(cp) >= 25000) return cp > 0 ? '+M' : '-M';
  const pawns = cp / 100;
  return `${pawns > 0 ? '+' : ''}${pawns.toFixed(1)}`;
}

interface RawPlyMove {
  san: string;
}

function MoveCell({
  move,
  rawMove,
  ply,
  active,
  onSelect,
}: {
  move?: MoveReviewItem;
  rawMove?: RawPlyMove;
  ply: number;
  active: boolean;
  onSelect: (ply: number) => void;
}) {
  const { t } = useI18n();
  const ref = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    const row = ref.current;
    const box = active ? row?.closest<HTMLElement>('[data-moves]') : null;
    if (!row || !box) return;
    // Only the list scrolls: on phones the page would carry the board away with it.
    const r = row.getBoundingClientRect();
    const b = box.getBoundingClientRect();
    if (r.top < b.top) box.scrollBy({ top: r.top - b.top, behavior: 'smooth' });
    else if (r.bottom > b.bottom) box.scrollBy({ top: r.bottom - b.bottom, behavior: 'smooth' });
  }, [active]);

  const san = move?.san ?? rawMove?.san;
  if (!san) return <span />;

  const evalText = move ? formatEvalShort(move.evalAfterCp) : '';

  return (
    <button
      ref={ref}
      type="button"
      onClick={() => onSelect(ply)}
      className={`grid w-full cursor-pointer grid-cols-[minmax(0,1fr)_18px_42px] items-center gap-1 rounded-md border px-2 py-1 text-left transition-colors ${
        active
          ? 'border-warn/60 bg-warn/15 font-bold text-fg'
          : 'border-transparent text-fg hover:bg-fg/5'
      }`}
    >
      <span className="flex min-w-0 items-center gap-1">
        <span className="truncate font-mono text-xs">{san}</span>
        {move?.isDeviation && (
          <span
            className="h-1.5 w-1.5 shrink-0 rounded-full bg-loss"
            title={t('Repertoire deviation (expected {move})', { move: move.expectedRepertoireSan ?? '' })}
          />
        )}
        {move?.isTransposition && (
          <span className="text-2xs text-ink" title={t('Transposed into repertoire')}>
            ⇄
          </span>
        )}
      </span>
      <span className="flex items-center justify-center">
        {move && <ClassificationIcon classification={move.classification} size={15} />}
      </span>
      <span className="text-right font-mono text-[11px] tabular-nums text-fg-3">
        {evalText}
      </span>
    </button>
  );
}

/**
 * ChessFlare-inspired move table: `# | White | Black | Clock`.
 * Works both pre-analysis (`rawMoves`) and post-analysis (`moves`, showing classification icons & evals).
 */
export default function ReviewMoveList({
  moves,
  rawMoves,
  clocks,
  whiteName,
  blackName,
  currentPly,
  onSelect,
}: {
  moves?: MoveReviewItem[];
  rawMoves?: RawPlyMove[];
  clocks?: Array<string | null>;
  whiteName?: string;
  blackName?: string;
  currentPly: number;
  onSelect: (ply: number) => void;
}) {
  const totalPlies = moves?.length ?? rawMoves?.length ?? 0;
  const rows = Math.ceil(totalPlies / 2);
  const showClocks = Boolean(clocks && clocks.length > 0);
  const gridCols = showClocks
    ? 'grid-cols-[2rem_minmax(0,1fr)_minmax(0,1fr)_3.25rem]'
    : 'grid-cols-[2rem_minmax(0,1fr)_minmax(0,1fr)]';

  return (
    <div className="flex min-h-0 flex-1 flex-col overflow-hidden">
      {(whiteName || blackName) && (
        <div
          className={`grid ${gridCols} items-center gap-1.5 border-b border-line bg-sunken/70 px-3 py-2 text-[11px] font-semibold text-fg-3`}
        >
          <span>#</span>
          <span className="truncate text-fg-2">{whiteName}</span>
          <span className="truncate text-fg-2">{blackName}</span>
          {showClocks && (
            <span className="flex justify-end" aria-hidden="true">
              <Clock className="h-3 w-3 text-fg-3" />
            </span>
          )}
        </div>
      )}

      <div data-moves className="relative flex-1 divide-y divide-line/40 overflow-y-auto px-2 py-1">
        {Array.from({ length: rows }, (_, i) => {
          const wPly = 2 * i + 1;
          const bPly = 2 * i + 2;
          const wClock = clocks?.[wPly - 1] ?? null;
          const bClock = clocks?.[bPly - 1] ?? null;
          return (
            <div key={i} className={`grid ${gridCols} items-center gap-1.5 py-0.5 text-xs hover:bg-fg/[0.02]`}>
              <span className="pl-1 font-mono text-[11px] font-semibold tabular-nums text-fg-3">
                {i + 1}.
              </span>
              <MoveCell
                move={moves?.[wPly - 1]}
                rawMove={rawMoves?.[wPly - 1]}
                ply={wPly}
                active={currentPly === wPly}
                onSelect={onSelect}
              />
              <MoveCell
                move={moves?.[bPly - 1]}
                rawMove={rawMoves?.[bPly - 1]}
                ply={bPly}
                active={currentPly === bPly}
                onSelect={onSelect}
              />
              {showClocks && (
                <div className="flex flex-col items-end pr-1 font-mono text-[10px] leading-tight tabular-nums text-fg-3">
                  <span>{wClock ? `▫ ${wClock}` : '–'}</span>
                  <span>{bClock ? `▪ ${bClock}` : ''}</span>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
