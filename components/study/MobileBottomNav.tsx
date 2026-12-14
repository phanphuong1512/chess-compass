'use client';

import React from 'react';
import { useI18n } from '@/components/i18n/I18nProvider';
import type { StudyNavTab } from '@/lib/navigation/routes';
import {
  Dashboard3DIcon,
  Book3DIcon,
  Blunder3DIcon,
  Games3DIcon,
  Search3DIcon,
} from '@/components/icons/Tactile3DIcons';

interface MobileBottomNavProps {
  activeTab: StudyNavTab;
  onSelectTab: (tab: StudyNavTab) => void;
}

const ITEMS: Array<{
  id: StudyNavTab;
  match: StudyNavTab[];
  label: string;
  Icon: React.ComponentType<{ className?: string }>;
}> = [
  { id: 'dashboard', match: ['dashboard'], label: 'Dashboard', Icon: Dashboard3DIcon },
  { id: 'repertoire', match: ['repertoire', 'explorer', 'library'], label: 'Repertoire', Icon: Book3DIcon },
  {
    id: 'blunder-review',
    match: ['blunder-review', 'puzzles', 'middlegame', 'endgames'],
    label: 'Mistakes',
    Icon: Blunder3DIcon,
  },
  { id: 'games', match: ['games'], label: 'Games', Icon: Games3DIcon },
  { id: 'scout', match: ['scout'], label: 'Scout', Icon: Search3DIcon },
];

/**
 * Fixed bottom tab bar on phone viewports (< 768px) giving one-tap thumb access
 * to the 5 primary workspace sections, mirroring native chess apps.
 */
export default function MobileBottomNav({ activeTab, onSelectTab }: MobileBottomNavProps) {
  const { t } = useI18n();

  return (
    <nav
      aria-label={t('Primary navigation')}
      className="md:hidden fixed inset-x-0 bottom-0 z-30 border-t border-line bg-surface/95 backdrop-blur-md pb-safe"
    >
      <div className="grid h-14 grid-cols-5 items-stretch">
        {ITEMS.map(({ id, match, label, Icon }) => {
          const active = match.includes(activeTab);
          return (
            <button
              key={id}
              type="button"
              onClick={() => onSelectTab(id)}
              aria-current={active ? 'page' : undefined}
              className={`relative flex flex-col items-center justify-center gap-0.5 px-1 transition-colors cursor-pointer ${
                active ? 'text-ink font-bold' : 'text-fg-3 hover:text-fg-2'
              }`}
            >
              {active && (
                <span
                  aria-hidden="true"
                  className="absolute top-0 h-0.5 w-8 rounded-full bg-ink"
                />
              )}
              <Icon className={`h-5 w-5 shrink-0 transition-transform ${active ? 'scale-105' : 'opacity-85'}`} />
              <span className="max-w-full truncate text-[10px] leading-tight">
                {t(label)}
              </span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}
