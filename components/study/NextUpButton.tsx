'use client';

import React from 'react';
import { Play } from 'lucide-react';
import { useI18n } from '@/components/i18n/I18nProvider';

/** The one main action of a lesson list: open the next lesson, by name. */
export default function NextUpButton({ started, title, onClick }: { started: boolean; title: string; onClick: () => void }) {
  const { t } = useI18n();
  return (
    <button type="button" onClick={onClick} className="btn-primary flex min-w-0 items-center gap-3 px-4 py-2.5 text-left max-sm:w-full">
      <Play className="h-4 w-4 shrink-0 fill-current" aria-hidden="true" />
      <span className="min-w-0">
        <span className="block text-xs font-semibold leading-4">{started ? t('Continue with') : t('Start with')}</span>
        <span className="block truncate text-sm leading-5">{title}</span>
      </span>
    </button>
  );
}
