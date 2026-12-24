'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { useI18n } from '@/components/i18n/I18nProvider';
import MiddlegameTacticsView from './MiddlegameTacticsView';
import StructuresView from './StructuresView';

/** The middlegame page: tactics, or pawn structures when the address has `?structure=` (`all` is their list). */
export default function MiddlegameView() {
  const { t } = useI18n();
  const [structure, setStructure] = useState<string | null>(null);

  useEffect(() => {
    const sync = () => setStructure(new URLSearchParams(window.location.search).get('structure'));
    sync();
    window.addEventListener('popstate', sync);
    return () => window.removeEventListener('popstate', sync);
  }, []);

  const open = useCallback((next: string | null) => {
    setStructure(next);
    const url = new URL(window.location.href);
    url.searchParams.delete('tactic');
    if (next) url.searchParams.set('structure', next);
    else url.searchParams.delete('structure');
    window.history.replaceState(null, '', url.toString());
    window.scrollTo({ top: 0 });
  }, []);

  const tabs = (
    <div className="seg-track max-sm:flex" role="group" aria-label={t('Middlegame parts')}>
      {(
        [
          [null, t('Tactics')],
          ['all', t('Pawn structures')],
        ] as const
      ).map(([id, label]) => {
        const active = (structure !== null) === (id !== null);
        return (
          <button
            key={label}
            type="button"
            aria-pressed={active}
            onClick={() => open(id)}
            className={`seg-tab whitespace-nowrap px-4 py-2 text-sm max-sm:flex-1 ${active ? 'seg-tab-active' : ''}`}
          >
            {label}
          </button>
        );
      })}
    </div>
  );

  return structure === null ? <MiddlegameTacticsView tabs={tabs} /> : <StructuresView tabs={tabs} id={structure} onOpen={open} />;
}
