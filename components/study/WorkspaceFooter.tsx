'use client';

import React from 'react';
import { useI18n } from '@/components/i18n/I18nProvider';

const LINK = 'rounded text-fg-2 transition-colors hover:text-fg';

/**
 * Page footer at the end of the scrolling content area (never inside the sidebar).
 * Only real things: the data sources and engine the app is built on. The right padding keeps
 * the links clear of the floating feedback button.
 */
export default function WorkspaceFooter() {
  const { t } = useI18n();
  return (
    <footer className="mt-10 border-t border-line">
      <div className="flex flex-col gap-3 px-4 pt-5 pb-20 text-xs sm:pb-5 sm:flex-row sm:items-center sm:justify-between sm:px-6 sm:pr-20 lg:px-8 lg:pr-20">
        <span className="text-fg-3 tabular-nums">© {new Date().getFullYear()} Chess Compass</span>
        <nav aria-label={t('Footer')} className="flex flex-wrap items-center gap-x-5 gap-y-2">
          <span className="text-fg-3">{t('Powered by')}</span>
          <a href="https://lichess.org" target="_blank" rel="noopener noreferrer" className={LINK}>
            Lichess
          </a>
          <a href="https://www.chess.com" target="_blank" rel="noopener noreferrer" className={LINK}>
            Chess.com
          </a>
          <a href="https://stockfishchess.org" target="_blank" rel="noopener noreferrer" className={LINK}>
            {t('Stockfish engine')}
          </a>
        </nav>
      </div>
    </footer>
  );
}
