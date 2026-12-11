'use client';

import GoogleIcon from '@/components/icons/GoogleIcon';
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
  CaretUpDown,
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
  className?: string;
  onCloseMobile?: () => void;
}

export default function StudySidebar({
  activeTab,
  onSelectTab,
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

      <div className="space-y-3 border-t border-rail-fg/15 p-3">
        {/* Utility row: labeled, so nobody has to guess what an icon does */}
        <div className={`relative grid gap-1 ${user ? 'grid-cols-2' : 'grid-cols-1'}`}>
          {user && <FeedbackMenu />}
          <SettingsMenu />
        </div>

        {/* Account */}
        {!user ? (
          <button
            type="button"
            onClick={loginWithGoogle}
            disabled={isLoading}
            className="flex h-9 w-full items-center justify-center gap-2 whitespace-nowrap rounded-lg bg-rail-fg px-2.5 text-xs font-semibold text-rail transition-colors duration-150 hover:bg-rail-fg/90 disabled:opacity-60"
          >
            <GoogleIcon />
            <span>{t('Sign in with Google')}</span>
          </button>
        ) : (
          <div ref={userMenuRef} className="relative">
            <button
              type="button"
              aria-expanded={userMenuOpen}
              aria-haspopup="menu"
              aria-label={t('Account menu')}
              onClick={() => setUserMenuOpen((prev) => !prev)}
              className={`flex w-full items-center gap-2.5 rounded-lg p-1.5 text-left transition-colors duration-150 ${
                userMenuOpen ? 'bg-rail-active' : 'hover:bg-rail-hover'
              }`}
            >
              {user.picture ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={user.picture}
                  alt=""
                  width={32}
                  height={32}
                  referrerPolicy="no-referrer"
                  className="h-8 w-8 shrink-0 rounded-full object-cover ring-1 ring-rail-fg/20"
                />
              ) : (
                <span
                  aria-hidden="true"
                  className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-rail-fg text-xs font-bold text-rail"
                >
                  {(user.name || user.email)[0].toUpperCase()}
                </span>
              )}
              <span className="min-w-0 flex-1">
                <span className="block truncate text-sm font-semibold leading-5 text-rail-fg">{user.name || user.email}</span>
                <span className="block truncate text-2xs text-rail-fg-2" title={user.email}>{user.email}</span>
              </span>
              <CaretUpDown size={14} weight="bold" aria-hidden="true" className="shrink-0 text-rail-fg-2" />
            </button>

            {userMenuOpen && (
              <div role="menu" className="absolute bottom-full left-0 right-0 z-50 mb-2 rounded-xl border border-line bg-raised p-1.5 text-fg shadow-2xl">
                <div className="mb-1 border-b border-fg/5 px-2.5 py-1.5">
                  <p className="truncate text-xs font-bold text-fg">{user.name}</p>
                  <p className="truncate text-2xs text-fg-2">{user.email}</p>
                </div>
                <LeaderboardNameEditor />
                <button
                  type="button"
                  role="menuitem"
                  onClick={logout}
                  className="flex w-full cursor-pointer items-center gap-2 rounded-lg px-2.5 py-1.5 text-xs font-medium text-loss transition-colors hover:bg-loss/10"
                >
                  <SignOut size={15} weight="bold" aria-hidden="true" />
                  <span>{t('Sign out')}</span>
                </button>
              </div>
            )}
          </div>
        )}
      </div>
    </aside>
  );
}
