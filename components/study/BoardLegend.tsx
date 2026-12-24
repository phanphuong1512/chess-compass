'use client';

import { useI18n } from '@/components/i18n/I18nProvider';
import type { LessonDrawing } from '@/lib/lessons/drawings';

/** Names the colours a lesson has on the board right now. */
export default function BoardLegend({ drawing }: { drawing: LessonDrawing }) {
  const { t } = useI18n();
  const has = (color: string) => drawing.arrows.some((a) => a.color === color);
  const items = [
    has('green') && { swatch: 'bg-[#15781b]', label: t('Move now') },
    has('blue') && { swatch: 'bg-[#003088]', label: t('Next idea') },
    has('red') && { swatch: 'bg-[#882020]', label: t('Threat') },
    drawing.keySquares.length > 0 && { swatch: 'bg-[#f59e0b]', label: t('Key square') },
    drawing.tinted.length > 0 && { swatch: 'bg-[#3b82f6]/40', label: t('Squares you control') },
  ].filter((x) => !!x);
  return (
    <ul className="mt-2 flex min-h-4 flex-wrap gap-x-4 gap-y-1 text-xs text-fg-2">
      {items.map((l) => (
        <li key={l.label} className="flex items-center gap-1.5">
          <span className={`h-2.5 w-2.5 rounded-sm ${l.swatch}`} aria-hidden="true" />
          {l.label}
        </li>
      ))}
    </ul>
  );
}
