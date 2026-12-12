'use client';

import React from 'react';
import { ChevronDown, MessageSquare, Plus } from 'lucide-react';
import type { MoveMark } from '@/types/chess';
import { useI18n } from '@/components/i18n/I18nProvider';
import { ClassificationIcon } from '@/components/icons/MoveClassificationIcons';
import { SanMoveFigurine } from '@/components/icons/ChessPieceIcons';
import { MAIN_MARKS, MARK_LABEL, MORE_MARKS } from '@/lib/chess/moveMarks';
import { usePopover } from './usePopover';

interface Props {
  /** "2." or "2…" */
  moveLabel: string;
  san: string;
  color: 'white' | 'black';
  mark?: MoveMark;
  hasComment: boolean;
  onPick: (mark: MoveMark) => void;
}

/** Move chip with a round + that opens the Add annotation menu (book, brilliant, … blunder). */
export default function MoveAnnotationPicker({ moveLabel, san, color, mark, hasComment, onPick }: Props) {
  const { t } = useI18n();
  const pop = usePopover();
  const [more, setMore] = React.useState(false);
  const marks = more ? [...MAIN_MARKS, ...MORE_MARKS] : MAIN_MARKS;

  return (
    <div ref={pop.rootRef} className="relative flex items-center gap-1.5">
      <span className="inline-flex h-7 items-center gap-1 rounded-lg border border-fg/10 bg-fg/5 px-2 text-xs font-bold text-fg tabular-nums">
        <span className="text-fg-3">{moveLabel}</span>
        <SanMoveFigurine san={san} color={color} size={13} />
        {mark && <ClassificationIcon classification={mark} size={14} />}
        {hasComment && <MessageSquare className="h-3 w-3 text-fg-3" />}
      </span>
      <button
        type="button"
        onClick={() => pop.setOpen(!pop.open)}
        aria-label={t('Add annotation')}
        aria-expanded={pop.open}
        className="inline-flex h-7 w-7 items-center justify-center rounded-full border border-fg/15 text-fg-2 hover:bg-fg/5 hover:text-fg cursor-pointer"
      >
        <Plus className="h-3.5 w-3.5" />
      </button>
      {pop.open && (
        <div
          role="menu"
          data-no-tip
          className="absolute left-0 top-9 z-40 w-72 rounded-xl border border-fg/10 bg-surface p-2 shadow-lg"
        >
          <p className="px-1.5 pb-1.5 text-2xs font-bold text-fg-3">{t('Add annotation')}</p>
          <div className="grid grid-cols-2 gap-1">
            {marks.map((m) => (
              <button
                key={m}
                type="button"
                role="menuitemradio"
                aria-checked={mark === m}
                onClick={() => {
                  onPick(m);
                  pop.setOpen(false);
                }}
                className={`flex items-center gap-2 rounded-lg px-2 py-1.5 text-left text-xs font-semibold cursor-pointer ${
                  mark === m ? 'bg-ink/15 text-fg' : 'text-fg-2 hover:bg-fg/5 hover:text-fg'
                }`}
              >
                <ClassificationIcon classification={m} size={16} />
                <span className="truncate">{t(MARK_LABEL[m])}</span>
              </button>
            ))}
          </div>
          {!more && (
            <button
              type="button"
              onClick={() => setMore(true)}
              className="mt-1 flex w-full items-center justify-center gap-1 rounded-lg py-1 text-2xs font-bold text-fg-3 hover:text-fg cursor-pointer"
            >
              {t('See more')}
              <ChevronDown className="h-3 w-3" />
            </button>
          )}
        </div>
      )}
    </div>
  );
}
