'use client';

import { useI18n } from '@/components/i18n/I18nProvider';
import React from 'react';
import { Play, GraduationCap, CheckCircle2 } from 'lucide-react';
import type { RepertoireLine } from '@/lib/chess/repertoireTree';

interface RepertoireLinesListProps {
  lines: RepertoireLine[];
  onSelectLine: (line: RepertoireLine) => void;
  onTrainLine?: (line: RepertoireLine) => void;
  currentFen?: string;
}

export default function RepertoireLinesList({
  lines,
  onSelectLine,
  onTrainLine,
  currentFen,
}: RepertoireLinesListProps) {
  const { t, tp } = useI18n();
  if (lines.length === 0) {
    return (
      <div className="py-8 text-center text-xs text-fg-2">
        <p>{t('No discrete lines found yet.')}</p>
        <p className="text-2xs text-fg-3 mt-1">
          {t('Make moves on the board to add variations or import a PGN study.')}
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-2 select-none">
      {lines.map((line, idx) => {
        const isCurrentLine = currentFen && line.moves.some((m) => m.toFen === currentFen);

        return (
          <div
            key={line.id || idx}
            onClick={() => onSelectLine(line)}
            className={`group rounded-xl border p-3 transition cursor-pointer ${
              isCurrentLine
                ? 'border-ink/40 bg-ink/10'
                : 'border-fg/[0.08] bg-fg/[0.02] hover:bg-fg/[0.06] hover:border-fg/15'
            }`}
          >
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2 mb-1">
                  <span
                    className={`rounded px-1.5 py-0.2 text-2xs font-bold ${
                      line.isMainLine
                        ? 'bg-ink/20 text-ink border border-ink/30'
                        : 'bg-fg/10 text-fg'
                    }`}
                  >
                    {line.isMainLine ? t('Main line') : t('Line {n}', { n: idx + 1 })}
                  </span>
                  <span className="text-2xs text-fg-2 font-mono">
                    {tp(line.moves.length, '{n} half-move', '{n} half-moves')}
                  </span>
                </div>

                <p className="font-mono text-xs font-semibold text-fg group-hover:text-ink transition-colors leading-relaxed line-clamp-2">
                  {line.formattedMoves}
                </p>
              </div>

              <div className="flex items-center gap-1 shrink-0 pt-0.5">
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onSelectLine(line);
                  }}
                  className="flex h-7 w-7 items-center justify-center rounded-lg bg-fg/5 hover:bg-fg/10 text-fg hover:text-fg transition-colors"
                  title={t('Load Line on Board')}
                >
                  <Play className="h-3.5 w-3.5 fill-current" />
                </button>

                {onTrainLine && (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onTrainLine(line);
                    }}
                    className="flex h-7 w-7 items-center justify-center rounded-lg bg-ink/15 hover:bg-ink/25 border border-ink/30 text-ink transition-colors"
                    title={t('Train this specific line')}
                  >
                    <GraduationCap className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
