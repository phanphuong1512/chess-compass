'use client';

import React from 'react';
import Link from 'next/link';
import {
  Compass,
  BookOpen,
  Sword,
  PuzzlePiece,
  ChartBar,
  Books,
  Trophy,
  Medal,
  Fire,
  CaretDown,
  X,
  SignOut,
  Crosshair,
  Crown,
} from '@phosphor-icons/react';
import { useAuth } from '@/lib/auth/useAuth';
import { studyTabToPath, type StudyNavTab } from '@/lib/navigation/routes';
import SettingsMenu from './SettingsMenu';
import FeedbackMenu from './FeedbackMenu';
import { usePopover } from './usePopover';
import LeaderboardNameEditor from './LeaderboardNameEditor';
import { useI18n } from '@/components/i18n/I18nProvider';
import { tk } from '@/lib/i18n';

export type { StudyNavTab };

interface StudySidebarProps {
  activeTab: StudyNavTab;
  onSelectTab: (tab: StudyNavTab) => void;
  learnedVariationsCount?: number;
  totalVariationsCap?: number;
  className?: string;
  onCloseMobile?: () => void;
}

export default function StudySidebar({
  activeTab,
  onSelectTab,
  learnedVariationsCount = 0,
  totalVariationsCap = 0,
  className = '',
  onCloseMobile,
}: StudySidebarProps) {
  const { user, isLoading, loginWithGoogle, logout } = useAuth();
  const { t } = useI18n();
  const { open: userMenuOpen, setOpen: setUserMenuOpen, rootRef: userMenuRef } = usePopover();

  type NavItem = { id: StudyNavTab; label: string; Icon: React.ElementType };
  const groups: Array<{ label: string; items: NavItem[] }> = [
    {
      label: tk('Prepare'),
      items: [
        { id: 'repertoire', label: tk('My Repertoire'), Icon: BookOpen },
        { id: 'scout', label: tk('Scout'), Icon: Crosshair },
        { id: 'explorer', label: tk('Explorer'), Icon: Compass },
        { id: 'library', label: tk('Library'), Icon: Books },
      ],
    },
    {
      label: tk('Train'),
      items: [
        { id: 'blunder-review', label: tk('Mistake review'), Icon: Fire },
        { id: 'puzzles', label: tk('Puzzles'), Icon: PuzzlePiece },
        { id: 'endgames', label: tk('Endgames'), Icon: Crown },
      ],
    },
    {
      label: tk('Analysis'),
      items: [
        { id: 'games', label: tk('Games'), Icon: Sword },
        { id: 'statistics', label: tk('Statistics'), Icon: ChartBar },
      ],
    },
    {
      label: tk('Community'),
      items: [
        { id: 'leaderboard', label: tk('Leaderboard'), Icon: Trophy },
        { id: 'achievements', label: tk('Achievements'), Icon: Medal },
      ],
    },
  ];

  const progressPercent = Math.min(
    100,
    Math.round((learnedVariationsCount / Math.max(totalVariationsCap, 1)) * 100)
  );

  return (
    <aside className={`w-[232px] shrink-0 bg-rail text-rail-fg flex flex-col justify-between h-full select-none ${className}`}>
      <div className="min-h-0 overflow-y-auto overscroll-contain">
        <div className="flex items-center justify-between px-4 pt-4 pb-2">
          <Link href="/repertoire" className="flex items-center gap-2.5 rounded-lg">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-rail-fg text-rail">
              <Compass size={20} weight="bold" />
            </span>
            <span className="font-narrow text-base font-bold tracking-tight">Chess Compass</span>
          </Link>
          {onCloseMobile && (
            <button
              type="button"
              onClick={onCloseMobile}
              aria-label={t('Close menu')}
              className="md:hidden flex h-9 w-9 items-center justify-center rounded-lg text-rail-fg-2 hover:bg-rail-hover hover:text-rail-fg"
            >
              <X size={18} />
            </button>
          )}
        </div>

        <nav aria-label={t('Main navigation')} className="px-3 pb-2">
          {groups.map((group) => (
            <div key={group.label} className="mt-2.5 first:mt-0.5">
              <p className="px-3 pb-0.5 text-xs font-semibold text-rail-fg-2">{t(group.label)}</p>
              <ul className="space-y-px">
                {group.items.map(({ id, label, Icon }) => {
                  const isActive = activeTab === id;
                  const href = studyTabToPath(id);
                  return (
                    <li key={id}>
                      <Link
                        href={href}
                        aria-current={isActive ? 'page' : undefined}
                        onClick={() => {
                          onSelectTab(id);
                          onCloseMobile?.();
                        }}
                        className={`flex w-full items-center gap-3 rounded-lg px-3 py-1.5 text-sm font-medium transition-colors duration-150 ${
                          isActive
                            ? 'bg-rail-active text-rail-fg font-semibold'
                            : 'text-rail-fg-2 hover:bg-rail-hover hover:text-rail-fg'
                        }`}
                      >
                        <Icon size={18} weight={isActive ? 'fill' : 'regular'} aria-hidden="true" />
                        <span>{t(label)}</span>
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}
        </nav>
      </div>

      <div className="space-y-2.5 border-t border-rail-fg/15 p-3">
        <div className="px-1">
          <div className="mb-1 flex items-center justify-between text-xs text-rail-fg-2">
            <span>{t('Positions drilled')}</span>
            <span className="tabular-nums text-rail-fg">
              {totalVariationsCap > 0 ? `${learnedVariationsCount} / ${totalVariationsCap}` : t('None yet')}
            </span>
          </div>
          <div
            className="h-1 w-full overflow-hidden rounded-full bg-rail-fg/15"
            role="progressbar"
            aria-label={t('Positions drilled at least once')}
            aria-valuenow={progressPercent}
            aria-valuemin={0}
            aria-valuemax={100}
          >
            <div className="h-full rounded-full bg-rail-fg transition-[width] duration-300" style={{ width: `${progressPercent}%` }} />
          </div>
        </div>

        <div className="relative flex items-center gap-1">
          <div className="min-w-0 flex-1">
        {/* User Auth Section */}
        {!user ? (
          <button
            type="button"
            onClick={loginWithGoogle}
            className="flex w-full items-center justify-center gap-2 whitespace-nowrap rounded-lg bg-rail-fg px-2.5 py-2 text-xs font-semibold text-rail transition-colors duration-150 hover:bg-rail-fg/90"
          >
            <svg className="h-4 w-4 shrink-0" viewBox="0 0 24 24">
              <path
                fill="#4285F4"
                d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
              />
              <path
                fill="#34A853"
                d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
              />
              <path
                fill="#FBBC05"
                d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"
              />
              <path
                fill="#EA4335"
                d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"
              />
            </svg>
            <span>{t('Sign in with Google')}</span>
          </button>
        ) : (
          <div ref={userMenuRef} className="relative">
            <button
              type="button"
              aria-expanded={userMenuOpen}
              aria-haspopup="menu"
              onClick={() => setUserMenuOpen((prev) => !prev)}
              className="flex w-full items-center justify-between rounded-lg p-1.5 text-left transition-colors hover:bg-rail-hover"
            >
              <div className="flex items-center gap-2.5 min-w-0">
                {user.picture ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={user.picture}
                    alt={user.name}
                    width={28}
                    height={28}
                    className="h-7 w-7 rounded-full object-cover shrink-0"
                  />
                ) : (
                  <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-rail-fg font-bold text-xs text-rail">
                    {(user.name || user.email)[0].toUpperCase()}
                  </div>
                )}
                <div className="min-w-0">
                  <p className="truncate text-xs font-semibold text-rail-fg">{user.name}</p>
                  <p className="truncate text-2xs text-rail-fg-2">{user.email}</p>
                </div>
              </div>
              <CaretDown size={14} weight="bold" className={`text-rail-fg-2 shrink-0 transition-transform ${userMenuOpen ? 'rotate-180' : ''}`} />
            </button>

            {/* Dropdown Menu */}
            {userMenuOpen && (
              <div role="menu" className="absolute bottom-full left-0 right-0 mb-2 rounded-xl border border-line bg-raised p-1.5 text-fg shadow-2xl z-50">
                <div className="px-2.5 py-1.5 border-b border-fg/5 mb-1">
                  <p className="text-xs font-bold text-fg truncate">{user.name}</p>
                  <p className="text-2xs text-fg-2 truncate">{user.email}</p>
                </div>
                <LeaderboardNameEditor />
                <button
                  type="button"
                  role="menuitem"
                  onClick={logout}
                  className="flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-xs font-medium text-loss hover:bg-loss/10 transition-colors cursor-pointer"
                >
                  <SignOut size={15} weight="bold" />
                  <span>{t('Sign out')}</span>
                </button>
              </div>
            )}
          </div>
        )}
          </div>
          {user && <FeedbackMenu />}
          <SettingsMenu />
        </div>
      </div>
    </aside>
  );
}
