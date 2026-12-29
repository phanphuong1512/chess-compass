'use client';

import React from 'react';
import { useI18n } from '@/components/i18n/I18nProvider';
import Link from '@/components/ui/IntentLink';
import { GUIDE_ROOT } from '@/lib/seo/site';

const LINK = 'rounded text-fg-2 transition-colors hover:text-fg';

/**
 * Page footer at the end of the scrolling content area (never inside the sidebar).
 * Only real things: the data sources and engine the app is built on. The right padding keeps
 * the links clear of the floating feedback button. The divider runs the full width of the content
 * area; only the text inside sits in the page gutter.
 */
export default function WorkspaceFooter({ gutter }: { gutter: string }) {
  const { t, locale } = useI18n();
  return (
    <footer className="mt-10 border-t border-line">
      <div className={gutter}>
      <div className="flex flex-col gap-3 pt-5 pb-20 text-xs sm:flex-row sm:items-center sm:justify-between sm:pb-5 sm:pr-24 xl:pr-0">
        <span className="text-fg-3">
          <span className="tabular-nums">© {new Date().getFullYear()} Chess Compass</span>
          <span className="mx-2 hidden sm:inline" aria-hidden="true">·</span>
          <span className="mt-1 block sm:mt-0 sm:inline">{t('Not affiliated with or endorsed by Chess.com or Lichess.')}</span>
        </span>
        <nav aria-label={t('Footer')} className="flex flex-wrap items-center gap-x-5 gap-y-2">
          <Link href="/about" className={LINK}>
            {t('About')}
          </Link>
          {/* A static page outside the app, so a plain link. */}
          <a href={GUIDE_ROOT[locale]} className={LINK}>
            {t('Opening guides')}
          </a>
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
      </div>
    </footer>
  );
}
