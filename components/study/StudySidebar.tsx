'use client';

import { Gift } from 'lucide-react';
import BrandMark from '@/components/icons/BrandMark';

import React from 'react';
import { createPortal } from 'react-dom';
import Link from '@/components/ui/IntentLink';
import {
  Dashboard3DIcon,
  Book3DIcon,
  Middlegame3DIcon,
  Endgame3DIcon,
  Blunder3DIcon,
  Puzzle3DIcon,
  Search3DIcon,
  Games3DIcon,
  Stats3DIcon,
  Trophy3DIcon,
  Profile3DIcon,
  Settings3DIcon,
  Premium3DIcon,
  Chat3DIcon,
  Logout3DIcon,
  Library3DIcon,
  Coach3DIcon,
} from '@/components/icons/Tactile3DIcons';
import {
  Compass,
  House,
  BookOpen,
  Sword,
  PuzzlePiece,
  ChartBar,
  Books,
  Trophy,
  Fire,
  CaretDown,
  CaretRight,
  CaretUp,
  Strategy,
  UserCircle,
  GearSix,
  X,
  SignOut,
  Crosshair,
  Crown,
  ChatCircleText,
} from '@phosphor-icons/react';
import { useAuth } from '@/lib/auth/useAuth';
import { studyTabToPath, type StudyNavTab } from '@/lib/navigation/routes';
import SettingsMenu, { LanguageRow, ThemeSwitchRow } from './SettingsMenu';
import { GoogleSignInButton } from './AuthGate';
import { openFeedbackDialog } from './FeedbackMenu';
import { usePopover } from './usePopover';
import { useI18n } from '@/components/i18n/I18nProvider';
import { tk } from '@/lib/i18n';
import { XP_PER_LEVEL } from '@/lib/progress/xp';
import { useMyProgress } from './useMyProgress';
import PlayerAvatar from './PlayerAvatar';
import SidebarPlan from './SidebarPlan';

/** "24k" style numbers for the account card. */
function compactNumber(n: number, tag: string): string {
  return new Intl.NumberFormat(tag, { notation: 'compact', maximumFractionDigits: 1 }).format(n);
}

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
  const { t, tag } = useI18n();
  const { open: userMenuOpen, setOpen: setUserMenuOpen, rootRef: userMenuRef } = usePopover();
  // Public name, total XP and level from real reviews; the card falls back to the email without them.
  // Refetched when the menu opens so a renamed account shows at once.
  const me = useMyProgress(user ? `${user.id}:${userMenuOpen}` : null);

  type NavLinkItem = { id: StudyNavTab; label: string; Icon: React.ElementType };
  const OPENING_ITEMS: NavLinkItem[] = [
    { id: 'repertoire', label: tk('My Repertoire'), Icon: Book3DIcon },
    { id: 'explorer', label: tk('Explorer'), Icon: Coach3DIcon },
    { id: 'library', label: tk('Library'), Icon: Library3DIcon },
  ];
  const openingsActive = activeTab === 'repertoire' || activeTab === 'explorer' || activeTab === 'library';

  const isMobileDrawer = Boolean(onCloseMobile);
  const [openingsMobileOpen, setOpeningsMobileOpen] = React.useState(openingsActive);
  const [flyout, setFlyout] = React.useState<{ top: number; left: number } | null>(null);
  const openingsTriggerRef = React.useRef<HTMLDivElement>(null);
  const closeTimerRef = React.useRef<number | null>(null);

  const clearCloseTimer = React.useCallback(() => {
    if (closeTimerRef.current !== null) {
      window.clearTimeout(closeTimerRef.current);
      closeTimerRef.current = null;
    }
  }, []);

  const openFlyout = React.useCallback(() => {
    if (isMobileDrawer) return;
    clearCloseTimer();
    const el = openingsTriggerRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const maxTop = Math.max(12, window.innerHeight - 210);
    setFlyout({
      top: Math.max(12, Math.min(rect.top - 8, maxTop)),
      left: rect.right + 8,
    });
  }, [isMobileDrawer, clearCloseTimer]);

  const scheduleCloseFlyout = React.useCallback(() => {
    clearCloseTimer();
    closeTimerRef.current = window.setTimeout(() => {
      setFlyout(null);
    }, 120);
  }, [clearCloseTimer]);

  React.useEffect(() => {
    if (!flyout) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setFlyout(null);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [flyout]);

  React.useEffect(() => () => clearCloseTimer(), [clearCloseTimer]);

  type SidebarEntry =
    | ({ kind: 'link' } & NavLinkItem)
    | { kind: 'flyout-openings'; id: 'openings'; label: string; Icon: React.ElementType };

  const groups: Array<{ label: string; items: SidebarEntry[] }> = [
    {
      label: tk('Main'),
      items: [
        { kind: 'link', id: 'dashboard', label: tk('Dashboard'), Icon: Dashboard3DIcon },
      ],
    },
    {
      label: tk('Study'),
      items: [
        { kind: 'flyout-openings', id: 'openings', label: tk('Openings'), Icon: Book3DIcon },
        { kind: 'link', id: 'middlegame', label: tk('Middlegame'), Icon: Middlegame3DIcon },
        { kind: 'link', id: 'endgames', label: tk('Endgames'), Icon: Endgame3DIcon },
      ],
    },
    {
      label: tk('Train'),
      items: [
        { kind: 'link', id: 'blunder-review', label: tk('Mistake review'), Icon: Blunder3DIcon },
        { kind: 'link', id: 'puzzles', label: tk('Puzzles'), Icon: Puzzle3DIcon },
      ],
    },
    {
      label: tk('Analysis'),
      items: [
        { kind: 'link', id: 'scout', label: tk('Scout'), Icon: Search3DIcon },
        { kind: 'link', id: 'games', label: tk('Games'), Icon: Games3DIcon },
        { kind: 'link', id: 'statistics', label: tk('Statistics'), Icon: Stats3DIcon },
      ],
    },
    {
      label: tk('Community'),
      items: [
        { kind: 'link', id: 'leaderboard', label: tk('Leaderboard'), Icon: Trophy3DIcon },
      ],
    },
  ];


  return (
    <aside className={`w-[232px] shrink-0 bg-rail text-rail-fg flex flex-col justify-between h-full select-none ${className}`}>
      <div className="min-h-0 overflow-y-auto overscroll-contain">
        <div className="flex items-center justify-between pl-6 pr-4 pt-4 pb-2">
          <Link
            href="/dashboard"
            onClick={() => {
              onSelectTab('dashboard');
              onCloseMobile?.();
            }}
            className="flex items-center gap-2 rounded-lg"
          >
            <BrandMark size={32} />
            <span className="whitespace-nowrap font-narrow text-base font-bold tracking-tight">Chess Compass</span>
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
              <p className="pb-0.5 pl-4 pr-3 text-xs font-semibold text-rail-fg-2">{t(group.label)}</p>
              <ul className="space-y-px">
                {group.items.map((entry) => {
                  if (entry.kind === 'flyout-openings') {
                    const Icon = entry.Icon;
                    const rowClass = `flex w-full items-center gap-3 rounded-lg py-[7px] pl-4 pr-3 text-[15px] font-medium transition-colors duration-150 ${
                      openingsActive
                        ? 'bg-rail-active text-rail-fg font-semibold'
                        : 'text-rail-fg-2 hover:bg-rail-hover hover:text-rail-fg'
                    }`;
                    if (isMobileDrawer) {
                      return (
                        <li key={entry.id}>
                          <button
                            type="button"
                            aria-expanded={openingsMobileOpen}
                            onClick={() => setOpeningsMobileOpen((v) => !v)}
                            className={rowClass}
                          >
                            <Icon size={18} weight={openingsActive ? 'fill' : 'regular'} className="h-6 w-6 shrink-0" aria-hidden="true" />
                            <span>{t(entry.label)}</span>
                            <CaretDown
                              size={14}
                              aria-hidden="true"
                              className={`ml-auto shrink-0 transition-transform ${openingsMobileOpen ? 'rotate-180' : ''}`}
                            />
                          </button>
                          {openingsMobileOpen && (
                            <ul className="mt-0.5 space-y-px border-l border-rail-fg/15 pl-3 ml-6">
                              {OPENING_ITEMS.map(({ id, label, Icon: SubIcon }) => {
                                const subActive = activeTab === id;
                                return (
                                  <li key={id}>
                                    <Link
                                      href={studyTabToPath(id)}
                                      aria-current={subActive ? 'page' : undefined}
                                      onClick={() => {
                                        onSelectTab(id);
                                        onCloseMobile?.();
                                      }}
                                      className={`flex w-full items-center gap-2.5 rounded-lg py-[6px] pl-2.5 pr-3 text-sm font-medium transition-colors ${
                                        subActive
                                          ? 'bg-rail-active text-rail-fg font-semibold'
                                          : 'text-rail-fg-2 hover:bg-rail-hover hover:text-rail-fg'
                                      }`}
                                    >
                                      <SubIcon size={16} weight={subActive ? 'fill' : 'regular'} className="h-5 w-5 shrink-0" aria-hidden="true" />
                                      <span>{t(label)}</span>
                                    </Link>
                                  </li>
                                );
                              })}
                            </ul>
                          )}
                        </li>
                      );
                    }
                    return (
                      <li key={entry.id}>
                        <div
                          ref={openingsTriggerRef}
                          onMouseEnter={openFlyout}
                          onMouseLeave={scheduleCloseFlyout}
                          onFocus={openFlyout}
                          onBlur={(e) => {
                            if (!e.currentTarget.contains(e.relatedTarget as Node)) scheduleCloseFlyout();
                          }}
                        >
                          <Link
                            href={studyTabToPath('repertoire')}
                            aria-haspopup="menu"
                            aria-expanded={Boolean(flyout)}
                            aria-current={openingsActive ? 'page' : undefined}
                            onClick={() => {
                              setFlyout(null);
                              onSelectTab('repertoire');
                            }}
                            className={rowClass}
                          >
                            <Icon size={18} weight={openingsActive ? 'fill' : 'regular'} className="h-6 w-6 shrink-0" aria-hidden="true" />
                            <span>{t(entry.label)}</span>
                            <CaretRight size={14} aria-hidden="true" className="ml-auto shrink-0 opacity-75" />
                          </Link>
                        </div>
                      </li>
                    );
                  }

                  const { id, label, Icon } = entry;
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
                        className={`flex w-full items-center gap-3 rounded-lg py-[7px] pl-4 pr-3 text-[15px] font-medium transition-colors duration-150 ${
                          isActive
                            ? 'bg-rail-active text-rail-fg font-semibold'
                            : 'text-rail-fg-2 hover:bg-rail-hover hover:text-rail-fg'
                        }`}
                      >
                        <Icon size={18} weight={isActive ? 'fill' : 'regular'} className="h-6 w-6 shrink-0" aria-hidden="true" />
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

      <div className="border-t border-rail-fg/15 p-3">
        {!user ? (
          <div className="space-y-2">
            <SettingsMenu />
            <GoogleSignInButton cta="signin-sidebar" onClick={loginWithGoogle} disabled={isLoading} fullWidth text="signin" />
          </div>
        ) : (
          <>
          <SidebarPlan user={user} onNavigate={onCloseMobile} />
          <div ref={userMenuRef} className="relative">
            {userMenuOpen && (
              <div role="menu" className="absolute bottom-full left-0 right-0 z-50 mb-2 rounded-xl border border-line bg-raised p-1.5 text-fg shadow-2xl">
                <Link
                  href="/profile"
                  role="menuitem"
                  onClick={() => {
                    setUserMenuOpen(false);
                    onCloseMobile?.();
                  }}
                  className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-sm text-fg transition-colors hover:bg-fg/5"
                >
                  <Profile3DIcon className="h-5 w-5 shrink-0" />
                  {t('My profile')}
                </Link>
                <Link
                  href="/settings"
                  role="menuitem"
                  onClick={() => {
                    setUserMenuOpen(false);
                    onCloseMobile?.();
                  }}
                  className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-sm text-fg transition-colors hover:bg-fg/5"
                >
                  <Settings3DIcon className="h-5 w-5 shrink-0" />
                  {t('Settings')}
                </Link>
                <Link
                  href={user.isPremium ? '/settings#billing' : '/pricing'}
                  role="menuitem"
                  onClick={() => {
                    setUserMenuOpen(false);
                    onCloseMobile?.();
                  }}
                  className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-sm text-fg transition-colors hover:bg-fg/5"
                >
                  <Premium3DIcon className="h-5 w-5 shrink-0" />
                  {user.isPremium ? t('Premium') : t('Go Premium')}
                </Link>
                <Link
                  href="/settings#billing"
                  role="menuitem"
                  onClick={() => {
                    setUserMenuOpen(false);
                    onCloseMobile?.();
                  }}
                  className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-sm text-fg transition-colors hover:bg-fg/5"
                >
                  <Gift className="h-5 w-5 shrink-0 text-ink" aria-hidden="true" />
                  {t('Invite friends')}
                </Link>
                <ThemeSwitchRow />
                <LanguageRow />
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    setUserMenuOpen(false);
                    onCloseMobile?.();
                    openFeedbackDialog();
                  }}
                  className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-sm text-fg transition-colors hover:bg-fg/5"
                >
                  <Chat3DIcon className="h-5 w-5 shrink-0" />
                  {t('Feedback')}
                </button>
                <div className="my-1 border-t border-line" />
                <button
                  type="button"
                  role="menuitem"
                  onClick={logout}
                  className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-sm font-medium text-loss transition-colors hover:bg-loss/10"
                >
                  <Logout3DIcon className="h-5 w-5 shrink-0" />
                  {t('Sign out')}
                </button>
              </div>
            )}
            <button
              type="button"
              aria-expanded={userMenuOpen}
              aria-haspopup="menu"
              aria-label={t('Account menu')}
              onClick={() => setUserMenuOpen((prev) => !prev)}
              className={`flex w-full items-center gap-3 rounded-2xl border p-2.5 text-left shadow-[0_3px_0_rgba(0,0,0,0.45),inset_0_1px_0_rgba(255,255,255,0.07)] transition-colors duration-150 ${
                userMenuOpen ? 'border-ink bg-rail-active' : 'border-rail-fg/15 bg-rail-hover/50 hover:border-ink/60 hover:bg-rail-hover'
              }`}
            >
              <span className="shrink-0 rounded-full ring-2 ring-rail-fg/15">
                <PlayerAvatar
                  avatar={me?.avatar ?? (user.picture ? { kind: 'google', url: user.picture } : null)}
                  name={me?.name || user.name || user.email}
                  size={40}
                />
              </span>
              <span className="min-w-0 flex-1">
                <span className="flex items-center gap-1.5 text-sm font-semibold leading-5 text-rail-fg">
                  <span className="truncate">{me?.name || user.name || user.email}</span>
                  {user.isPremium && <Premium3DIcon className="h-4 w-4 shrink-0" />}
                </span>
                {me ? (
                  <>
                    <span className="block text-2xs leading-4 text-rail-fg-2">
                      <span className="font-semibold text-warn">{t('Lv. {n}', { n: me.level })}</span>
                      {' · '}
                      <span className="tabular-nums">{t('{xp} XP', { xp: compactNumber(me.totalXp, tag) })}</span>

                    </span>
                    <span
                      className="mt-1 block h-1.5 overflow-hidden rounded-full bg-rail-fg/15"
                      role="progressbar"
                      aria-label={t('Progress to level {n}', { n: me.level + 1 })}
                      aria-valuemin={0}
                      aria-valuemax={XP_PER_LEVEL}
                      aria-valuenow={me.totalXp % XP_PER_LEVEL}
                    >
                      <span className="block h-full rounded-full bg-warn" style={{ width: `${((me.totalXp % XP_PER_LEVEL) / XP_PER_LEVEL) * 100}%` }} />
                    </span>
                  </>
                ) : (
                  <span className="block truncate text-2xs text-rail-fg-2" title={user.email}>{user.email}</span>
                )}
              </span>
              <CaretUp size={14} weight="bold" aria-hidden="true" className={`shrink-0 text-rail-fg-2 transition-transform ${userMenuOpen ? 'rotate-180' : ''}`} />
            </button>
          </div>
          </>
        )}
      </div>
      {flyout &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            role="menu"
            aria-label={t('Openings')}
            onMouseEnter={clearCloseTimer}
            onMouseLeave={scheduleCloseFlyout}
            onFocus={clearCloseTimer}
            onBlur={(e) => {
              if (!e.currentTarget.contains(e.relatedTarget as Node)) scheduleCloseFlyout();
            }}
            style={{ top: flyout.top, left: flyout.left }}
            className="fixed z-[110] w-64 rounded-2xl border border-line bg-raised p-2 text-fg shadow-2xl"
          >
            {/* Invisible bridge so moving diagonally from the sidebar row into the card keeps the flyout open. */}
            <span aria-hidden="true" className="absolute -left-3 inset-y-0 w-3" />
            <p className="px-3 pt-1.5 pb-1 text-xs font-semibold text-fg-3">{t('Openings')}</p>
            <div className="space-y-0.5">
              {OPENING_ITEMS.map(({ id, label, Icon }) => {
                const subActive = activeTab === id;
                return (
                  <Link
                    key={id}
                    role="menuitem"
                    href={studyTabToPath(id)}
                    aria-current={subActive ? 'page' : undefined}
                    onClick={() => {
                      setFlyout(null);
                      onSelectTab(id);
                    }}
                    className={`flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-bold transition-colors ${
                      subActive
                        ? 'bg-fg/[0.08] text-fg'
                        : 'text-fg-2 hover:bg-fg/[0.05] hover:text-fg'
                    }`}
                  >
                    <Icon size={18} weight={subActive ? 'fill' : 'regular'} className="h-5 w-5 shrink-0" aria-hidden="true" />
                    <span>{t(label)}</span>
                  </Link>
                );
              })}
            </div>
          </div>,
          document.body
        )}
    </aside>
  );
}
