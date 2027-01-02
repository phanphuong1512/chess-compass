'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import { AlertCircle, ArrowLeft, ArrowRight, BookOpen, Loader2, Moon, Search, Sun, Upload } from 'lucide-react';
import { Chess } from 'chess.js';
import BrandMark from '@/components/icons/BrandMark';
import { ChessComLogoIcon, LichessLogoIcon } from '@/components/icons/PlatformIcons';
import { useI18n } from '@/components/i18n/I18nProvider';
import { GoogleSignInButton } from '@/components/study/AuthGate';
import { fetchChessComGames } from '@/lib/api/chesscom';
import { fetchLichessGames } from '@/lib/api/lichess';
import type { AuthUser } from '@/lib/auth';
import { addConnectedAccounts, readConnectedAccounts } from '@/lib/chess/connectedAccounts';
import { MASTER_COURSES } from '@/lib/chess/libraryCourses';
import { summarizeOpeningInsights, type OnboardingInsightsSummary, type OpeningInsightBucket } from '@/lib/chess/onboardingInsights';
import type { PlayerAccount } from '@/lib/chess/playerAccounts';
import { TRY_COURSE_ID, courseForOpening } from '@/lib/chess/tryLine';
import { errorText, LOCALES, LOCALE_NAMES } from '@/lib/i18n';
import type { ImportedGame } from '@/types/chess';
import MiniBoard from './MiniBoard';
import TryLineBoard from './TryLineBoard';
import WorkspaceFooter from './WorkspaceFooter';
import { ResultBar } from './charts';

interface OnboardingViewProps {
  user: AuthUser | null;
  onLogin: () => void;
  onSkip: () => void;
  onAlreadyHaveRepertoire: () => void;
  onOpenLibrary: (courseId?: string) => void;
  onOpenBuildFromGames: () => void;
}

type Platform = PlayerAccount['platform'];
type Names = Record<Platform, string>;

const PLATFORMS: Array<{ id: Platform; label: string; Icon: typeof ChessComLogoIcon }> = [
  { id: 'chesscom', label: 'Chess.com', Icon: ChessComLogoIcon },
  { id: 'lichess', label: 'Lichess', Icon: LichessLogoIcon },
];
const LIBRARY_LINES = MASTER_COURSES.reduce((n, c) => n + c.lines, 0);
const LINK = 'inline-flex min-h-9 items-center gap-1.5 text-sm font-semibold text-fg-2 underline-offset-4 transition-colors hover:text-fg hover:underline';

/** The position an opening is known by: its course's defining moves, else the first moves of the game. */
function openingFen(o: OpeningInsightBucket): string {
  const chess = new Chess();
  try {
    for (const san of courseForOpening(o)?.firstMoves ?? o.sampleMoves.split(' ').filter(Boolean).slice(0, 6)) chess.move(san);
  } catch {}
  return chess.fen();
}

/**
 * The first screen. A visitor can play a line at once, or enter a username to see which opening costs
 * them the most. Someone who scanned and then signed in gets the same result back, without typing again.
 */
export default function OnboardingView({ user, onLogin, onSkip, onAlreadyHaveRepertoire, onOpenLibrary, onOpenBuildFromGames }: OnboardingViewProps) {
  const { t, locale, setLocale } = useI18n();
  const [platform, setPlatform] = useState<Platform>('chesscom');
  const [names, setNames] = useState<Names>({ chesscom: '', lichess: '' });
  const [scanning, setScanning] = useState(false);
  // A new member whose account is already known goes straight to the result.
  const [restoring, setRestoring] = useState(() => Boolean(user) && readConnectedAccounts().length > 0);
  const [error, setError] = useState<string | null>(null);
  const [insights, setInsights] = useState<OnboardingInsightsSummary | null>(null);
  const [theme, setTheme] = useState<'light' | 'dark'>('dark');
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => setTheme(document.documentElement.dataset.theme === 'light' ? 'light' : 'dark'), []);
  const toggleTheme = () => {
    const next = theme === 'dark' ? 'light' : 'dark';
    document.documentElement.dataset.theme = next;
    try {
      localStorage.setItem('cc_theme', next);
    } catch {}
    setTheme(next);
  };

  const scan = useCallback(
    async (wanted: Names) => {
      setScanning(true);
      setError(null);
      const games: ImportedGame[] = [];
      const errors: string[] = [];
      const found: PlayerAccount[] = [];
      const load = async (account: PlayerAccount) => {
        try {
          const list = account.platform === 'lichess' ? await fetchLichessGames(account.username, 40) : await fetchChessComGames(account.username, 2);
          if (list.length > 0) found.push(account);
          games.push(...list);
        } catch (err) {
          errors.push(errorText(err, t, account.platform === 'lichess' ? 'Could not fetch the Lichess games.' : 'Could not fetch the Chess.com games.'));
        }
      };
      try {
        const accounts = PLATFORMS.map((p) => ({ platform: p.id, username: wanted[p.id].trim() })).filter((a) => a.username);
        await Promise.all(accounts.map(load));
        if (games.length === 0) {
          setError(errors.length > 0 ? errors.join(' · ') : t('No public games were found for that username. Check the spelling and try again.'));
          return;
        }
        addConnectedAccounts(found);
        setInsights(summarizeOpeningInsights(games, accounts.map((a) => a.username)));
      } catch (err) {
        setError(errorText(err, t, 'Could not analyse the games.'));
      } finally {
        setScanning(false);
      }
    },
    [t]
  );

  // Accounts linked before (as a visitor, just before signing in): fill them in, and show a new member their result.
  const restored = useRef(false);
  useEffect(() => {
    if (restored.current) return;
    restored.current = true;
    const linked = readConnectedAccounts();
    if (linked.length === 0) return;
    const known: Names = {
      chesscom: linked.find((a) => a.platform === 'chesscom')?.username ?? '',
      lichess: linked.find((a) => a.platform === 'lichess')?.username ?? '',
    };
    setNames(known);
    setPlatform(known.chesscom ? 'chesscom' : 'lichess');
    if (user) void scan(known).finally(() => setRestoring(false));
  }, [user, scan]);

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (scanning) return;
    if (!names.chesscom.trim() && !names.lichess.trim()) {
      setError(t('Enter your username first.'));
      inputRef.current?.focus();
      return;
    }
    void scan(names);
  };

  const otherLocale = LOCALES.find((l) => l !== locale) ?? locale;

  return (
    <div className="flex h-[100dvh] w-full flex-col overflow-y-auto bg-canvas text-fg">
      <header className="mx-auto flex h-16 w-full max-w-[1120px] shrink-0 items-center justify-between gap-3 px-4 sm:px-6">
        <div className="flex shrink-0 items-center gap-2">
          <BrandMark size={32} />
          <span className="whitespace-nowrap font-narrow text-base font-bold tracking-tight">Chess Compass</span>
        </div>
        <div className="flex min-w-0 items-center gap-1 sm:gap-2">
          <button
            type="button"
            lang={otherLocale}
            onClick={() => setLocale(otherLocale)}
            aria-label={LOCALE_NAMES[otherLocale]}
            title={LOCALE_NAMES[otherLocale]}
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-xs font-bold text-fg-2 transition-colors hover:bg-fg/[0.06] hover:text-fg"
          >
            {otherLocale.toUpperCase()}
          </button>
          <button
            type="button"
            onClick={toggleTheme}
            aria-label={theme === 'dark' ? t('Switch to light theme') : t('Switch to dark theme')}
            title={theme === 'dark' ? t('Switch to light theme') : t('Switch to dark theme')}
            className="hidden h-9 w-9 items-center justify-center rounded-lg text-fg-2 transition-colors hover:bg-fg/[0.06] hover:text-fg sm:flex"
          >
            {theme === 'dark' ? <Sun size={17} aria-hidden="true" /> : <Moon size={17} aria-hidden="true" />}
          </button>
          {user ? (
            <button type="button" onClick={onSkip} className="btn-tactile inline-flex min-w-0 items-center gap-1.5 px-3.5 text-xs">
              <span className="max-w-[140px] truncate">{user.name}</span>
              <ArrowRight size={14} aria-hidden="true" />
            </button>
          ) : (
            <GoogleSignInButton cta="signin-welcome-top" onClick={onLogin} compact text="signin" returnTo="/dashboard" />
          )}
        </div>
      </header>

      {insights ? (
        <Results
          insights={insights}
          signedIn={Boolean(user)}
          onBack={() => setInsights(null)}
          onLogin={onLogin}
          onSkip={onSkip}
          onOpenLibrary={onOpenLibrary}
          onOpenBuildFromGames={onOpenBuildFromGames}
        />
      ) : restoring ? (
        <main className="flex flex-1 flex-col items-center justify-center gap-4 pb-16" aria-busy="true">
          <BrandMark size={56} className="motion-safe:animate-pulse" />
          <p role="status" className="text-sm font-medium text-fg-2">{t('Reading your games…')}</p>
        </main>
      ) : (
        <main className="mx-auto grid w-full max-w-[1120px] flex-1 grid-cols-1 content-start gap-x-14 gap-y-7 px-4 pb-10 pt-3 sm:px-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,500px)] lg:grid-rows-[1fr_auto_auto_1fr] lg:gap-y-8 lg:pt-4">
          <div className="lg:col-start-1 lg:row-start-2">
            <h1 className="text-balance font-narrow text-[1.75rem] font-bold leading-[1.15] tracking-tight sm:text-4xl lg:text-[2.75rem]">
              {t('Know your next move, and why.')}
            </h1>
            <p className="mt-3 hidden max-w-[46ch] text-base leading-relaxed text-fg-2 sm:block">
              {t('Learn openings by playing them. A coach explains every move, reviews come back before you forget, and your own games show where to start.')}
            </p>
          </div>

          <div className="lg:col-start-2 lg:row-span-4 lg:row-start-1 lg:self-center">
            <TryLineBoard onContinue={() => onOpenLibrary(TRY_COURSE_ID)} />
          </div>

          <div className="border-t border-line pt-6 lg:col-start-1 lg:row-start-3 lg:border-t-0 lg:pt-0">
            <form onSubmit={submit} noValidate className="max-w-[460px]">
              <h2 className="text-base font-bold">{t('Find the opening that costs you the most points')}</h2>
              <div role="group" aria-label={t('Platform')} className="seg-track mt-3 text-sm">
                {PLATFORMS.map(({ id, label, Icon }) => (
                  <button
                    key={id}
                    type="button"
                    aria-pressed={platform === id}
                    onClick={() => {
                      setPlatform(id);
                      setError(null);
                      inputRef.current?.focus();
                    }}
                    className={`seg-tab inline-flex h-9 items-center gap-2 px-3.5 ${platform === id ? 'seg-tab-active' : ''}`}
                  >
                    <Icon size={17} />
                    {label}
                  </button>
                ))}
              </div>
              <div className="mt-2.5 flex flex-col gap-2.5 sm:flex-row">
                <input
                  ref={inputRef}
                  type="text"
                  value={names[platform]}
                  onChange={(e) => {
                    setNames({ ...names, [platform]: e.target.value });
                    setError(null);
                  }}
                  aria-label={platform === 'chesscom' ? t('Chess.com username') : t('Lichess username')}
                  aria-invalid={Boolean(error)}
                  aria-describedby="scan-note"
                  placeholder={platform === 'chesscom' ? t('Chess.com username') : t('Lichess username')}
                  autoComplete="off"
                  autoCapitalize="none"
                  spellCheck={false}
                  className="h-12 w-full min-w-0 shrink-0 rounded-xl sm:w-auto sm:flex-1 sm:shrink border border-line-strong bg-sunken px-4 text-base font-medium text-fg outline-none transition-colors placeholder:text-fg-3 focus:border-ink"
                />
                <button type="submit" data-cta="welcome-scan" disabled={scanning} className="btn-primary inline-flex h-12 shrink-0 items-center justify-center gap-2 px-5 text-sm">
                  {scanning ? <Loader2 size={17} className="animate-spin" aria-hidden="true" /> : <Search size={17} aria-hidden="true" />}
                  <span aria-live="polite">{scanning ? t('Reading your games…') : t('Scan my games')}</span>
                </button>
              </div>
              <p id="scan-note" role={error ? 'alert' : undefined} className={`mt-2 flex min-h-5 items-start gap-1.5 text-xs ${error ? 'font-medium text-loss' : 'text-fg-2'}`}>
                {error && <AlertCircle size={14} className="mt-px shrink-0" aria-hidden="true" />}
                {error ?? t('Only your public games are scanned. We never ask for a password.')}
              </p>
            </form>

            <div className="mt-5 flex flex-wrap items-center gap-x-6 gap-y-1">
              <button type="button" onClick={() => onOpenLibrary()} className={LINK}>
                <BookOpen size={16} aria-hidden="true" />
                {t('Choose an opening')}
              </button>
              <button type="button" onClick={onAlreadyHaveRepertoire} className={LINK}>
                <Upload size={16} aria-hidden="true" />
                {t('Import my PGN')}
              </button>
              <button type="button" onClick={onSkip} className={LINK}>
                {t('Look around first')}
                <ArrowRight size={15} aria-hidden="true" />
              </button>
            </div>
            <p className="mt-4 text-xs tabular-nums text-fg-2">
              {t('Free to start: {courses} opening courses with {lines} lines from master games.', {
                courses: MASTER_COURSES.length,
                lines: LIBRARY_LINES.toLocaleString(locale === 'vi' ? 'vi-VN' : 'en-US'),
              })}
            </p>
          </div>
        </main>
      )}
      <WorkspaceFooter gutter="mx-auto w-full max-w-[1120px] px-4 sm:px-6" />
    </div>
  );
}

/** What the scan found: the one opening to work on first, then the rest. */
function Results({
  insights,
  signedIn,
  onBack,
  onLogin,
  onSkip,
  onOpenLibrary,
  onOpenBuildFromGames,
}: {
  insights: OnboardingInsightsSummary;
  signedIn: boolean;
  onBack: () => void;
} & Pick<OnboardingViewProps, 'onLogin' | 'onSkip' | 'onOpenLibrary' | 'onOpenBuildFromGames'>) {
  const { t, tp } = useI18n();
  const heading = useRef<HTMLHeadingElement>(null);
  const top = useRef<HTMLElement>(null);
  useEffect(() => {
    top.current?.parentElement?.scrollTo({ top: 0 });
    heading.current?.focus({ preventScroll: true });
  }, []);

  const [worst, ...others] = insights.weakestOpenings;
  const course = worst ? courseForOpening(worst) : null;
  const side = (o: OpeningInsightBucket) => (o.color === 'white' ? t('As White') : t('As Black'));
  const record = (o: OpeningInsightBucket) => t('{w}W / {d}D / {l}L', { w: o.wins, d: o.draws, l: o.losses });

  return (
    <main ref={top} className="mx-auto w-full max-w-[880px] flex-1 px-4 pb-12 pt-3 sm:px-6 lg:pt-8">
      <button type="button" onClick={onBack} className={LINK}>
        <ArrowLeft size={16} aria-hidden="true" />
        {t('Scan another account')}
      </button>

      <section className="mt-4 grid items-center gap-6 sm:grid-cols-[minmax(0,1fr)_260px] sm:gap-10">
        <div>
          <p className="text-sm font-medium tabular-nums text-fg-2">
            {tp(insights.totalGames, '{n} recent game analysed', '{n} recent games analysed')}
          </p>
          <h1 ref={heading} tabIndex={-1} className="mt-1.5 text-balance font-narrow text-[1.75rem] font-bold leading-[1.15] tracking-tight outline-none focus-visible:!outline-none sm:text-4xl">
            {worst ? t('Start with the {name}', { name: worst.name }) : t('No opening is costing you points')}
          </h1>
          <p className="mt-3 max-w-[48ch] text-base leading-relaxed tabular-nums text-fg-2">
            {worst
              ? tp(
                  worst.games,
                  '{side}, you scored {score}% in {n} game. No other opening costs you more points.',
                  '{side}, you scored {score}% in {n} games. No other opening costs you more points.',
                  { side: side(worst), score: worst.scorePct }
                )
              : t('You score at least half the points in every opening we saw. Pick a new one, or save the ones you already play.')}
          </p>
          <div className="mt-5 flex flex-wrap items-center gap-x-5 gap-y-2">
            <button
              type="button"
              onClick={() => onOpenLibrary(course?.id)}
              className="btn-primary inline-flex h-12 items-center justify-center gap-2 px-5 text-sm max-sm:w-full"
            >
              {course ? t('Learn this opening') : t('Choose an opening')}
              <ArrowRight size={16} aria-hidden="true" />
            </button>
            {signedIn && (
              <button type="button" onClick={onOpenBuildFromGames} className={LINK}>
                {t('Build it from my games')}
              </button>
            )}
          </div>
        </div>
        {worst && (
          <div className="order-first w-full max-w-[220px] sm:order-none sm:max-w-none">
            <MiniBoard fen={openingFen(worst)} orientation={worst.color} fluid label={worst.name} />
          </div>
        )}
      </section>

      <section className="mt-9 border-t border-line pt-6">
        <h2 className="text-base font-bold">{t('All your games')}</h2>
        <div className="mt-3 max-w-[420px]">
          <ResultBar wins={insights.wins} draws={insights.draws} losses={insights.losses} />
        </div>
      </section>

      {others.length > 0 && (
        <section className="mt-8">
          <h2 className="text-base font-bold">{t('Then work on these')}</h2>
          <ul className="mt-2 divide-y divide-line border-y border-line">
            {others.map((o) => {
              const c = courseForOpening(o);
              return (
                <li key={o.key}>
                  <button
                    type="button"
                    onClick={() => onOpenLibrary(c?.id)}
                    className="flex w-full items-center gap-3 py-3 text-left transition-colors hover:bg-fg/[0.04] sm:px-2"
                  >
                    <MiniBoard fen={openingFen(o)} orientation={o.color} size={64} label={o.name} />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-semibold">{o.name}</span>
                      <span className="block text-xs tabular-nums text-fg-2">
                        {side(o)}, {record(o)}
                      </span>
                    </span>
                    <span className="text-sm font-bold tabular-nums text-loss">{o.scorePct}%</span>
                    <ArrowRight size={16} className="shrink-0 text-fg-3" aria-hidden="true" />
                  </button>
                </li>
              );
            })}
          </ul>
        </section>
      )}

      <div className="mt-8 flex flex-wrap items-center justify-between gap-4">
        {!signedIn && (
          <div className="flex flex-wrap items-center gap-3">
            <GoogleSignInButton cta="signin-welcome-end" onClick={onLogin} compact returnTo="/dashboard" />
            <span className="text-sm text-fg-2">{t('Sign in to keep this result and save what you learn.')}</span>
          </div>
        )}
        <button type="button" onClick={onSkip} className={LINK}>
          {signedIn ? t('Go to my dashboard') : t('Look around first')}
          <ArrowRight size={15} aria-hidden="true" />
        </button>
      </div>
    </main>
  );
}
