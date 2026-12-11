'use client';

import { useI18n } from '@/components/i18n/I18nProvider';
import React, { useEffect, useState } from 'react';
import { errorText, LOCALES, LOCALE_NAMES } from '@/lib/i18n';
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Check,
  CircleNotch,
  Compass,
  Crosshair,
  MagnifyingGlass,
  Moon,
  SignIn,
  Sparkle,
  Sun,
  UploadSimple,
  WarningCircle,
} from '@phosphor-icons/react';
import {
  LichessLogoIcon,
  ChessComLogoIcon,
} from '@/components/icons/PlatformIcons';
import { ResultBar } from './charts';
import { fetchLichessGames } from '@/lib/api/lichess';
import { fetchChessComGames } from '@/lib/api/chesscom';
import {
  summarizeOpeningInsights,
  type OnboardingInsightsSummary,
} from '@/lib/chess/onboardingInsights';
import { formatChessScore } from '@/lib/chess/scoreFormat';
import type { ImportedGame } from '@/types/chess';
import type { AuthUser } from '@/lib/auth';

interface OnboardingViewProps {
  user: AuthUser | null;
  onLogin: () => void;
  onSkip: () => void;
  onAlreadyHaveRepertoire: () => void;
  onOpenLibrary: () => void;
  onOpenBuildFromGames: () => void;
  onOpenScout: () => void;
}

interface StoredConnectedAccount {
  id: string;
  platform: 'lichess' | 'chesscom';
  username: string;
  lastSynced: number;
}

function persistConnectedAccounts(lichessUsername: string, chesscomUsername: string): void {
  if (typeof window === 'undefined') return;
  try {
    const raw =
      localStorage.getItem('cc_connected_accounts') ||
      localStorage.getItem('gma_connected_accounts');
    const existing: StoredConnectedAccount[] = raw ? JSON.parse(raw) : [];
    const list = Array.isArray(existing) ? [...existing] : [];

    const upsert = (platform: 'lichess' | 'chesscom', rawName: string) => {
      const clean = rawName.trim();
      if (!clean) return;
      const idx = list.findIndex(
        (a) => a.platform === platform && a.username.toLowerCase() === clean.toLowerCase()
      );
      if (idx >= 0) {
        list[idx] = { ...list[idx], lastSynced: Date.now() };
      } else {
        list.push({
          id: `${platform}_${clean.toLowerCase()}_${Date.now()}`,
          platform,
          username: clean,
          lastSynced: Date.now(),
        });
      }
    };

    upsert('lichess', lichessUsername);
    upsert('chesscom', chesscomUsername);

    const serialized = JSON.stringify(list);
    localStorage.setItem('cc_connected_accounts', serialized);
    localStorage.setItem('gma_connected_accounts', serialized);
  } catch {
    // Ignore localStorage quota errors
  }
}

export default function OnboardingView({
  user,
  onLogin,
  onSkip,
  onAlreadyHaveRepertoire,
  onOpenLibrary,
  onOpenBuildFromGames,
  onOpenScout,
}: OnboardingViewProps) {
  const { t, tp, locale, setLocale } = useI18n();
  const [lichessUsername, setLichessUsername] = useState('');
  const [chesscomUsername, setChesscomUsername] = useState('');
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [insights, setInsights] = useState<OnboardingInsightsSummary | null>(null);
  const [theme, setTheme] = useState<'light' | 'dark'>('dark');

  useEffect(() => {
    if (typeof document !== 'undefined') {
      setTheme(document.documentElement.dataset.theme === 'light' ? 'light' : 'dark');
    }
  }, []);

  const toggleTheme = () => {
    const next = theme === 'dark' ? 'light' : 'dark';
    if (typeof document !== 'undefined') {
      document.documentElement.dataset.theme = next;
    }
    try {
      localStorage.setItem('cc_theme', next);
    } catch {}
    setTheme(next);
  };

  const hasInput = lichessUsername.trim().length > 0 || chesscomUsername.trim().length > 0;
  const activeStep = insights ? 2 : 1;

  const handleAnalyze = async (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!hasInput || isAnalyzing) return;

    setIsAnalyzing(true);
    setErrorMessage(null);
    setStatusMessage(t('Fetching your recent public games…'));

    const fetchedGames: ImportedGame[] = [];
    const errors: string[] = [];

    try {
      const tasks: Array<Promise<void>> = [];

      if (lichessUsername.trim()) {
        tasks.push(
          fetchLichessGames(lichessUsername.trim(), 40)
            .then((games) => {
              fetchedGames.push(...games);
            })
            .catch((err) => {
              errors.push(
                errorText(err, t, 'Could not fetch the Lichess games.')
              );
            })
        );
      }

      if (chesscomUsername.trim()) {
        tasks.push(
          fetchChessComGames(chesscomUsername.trim(), 2)
            .then((games) => {
              fetchedGames.push(...games);
            })
            .catch((err) => {
              errors.push(
                errorText(err, t, 'Could not fetch the Chess.com games.')
              );
            })
        );
      }

      await Promise.all(tasks);

      if (fetchedGames.length === 0) {
        setErrorMessage(
          errors.length > 0
            ? errors.join(' · ')
            : t('No public games were found for that username. Check the spelling and try again.')
        );
        return;
      }

      setStatusMessage(tp(fetchedGames.length, 'Scanning {n} game…', 'Scanning {n} games…'));
      persistConnectedAccounts(lichessUsername, chesscomUsername);
      const summary = summarizeOpeningInsights(fetchedGames, [
        lichessUsername,
        chesscomUsername,
      ]);
      setInsights(summary);
    } catch (err) {
      setErrorMessage(errorText(err, t, 'Could not analyse the games.'));
    } finally {
      setIsAnalyzing(false);
      setStatusMessage(null);
    }
  };

  return (
    <div className="min-h-screen w-full bg-canvas text-fg flex flex-col">
      {/* Top Bar */}
      <header className="border-b border-line bg-surface">
        <div className="mx-auto flex h-14 w-full max-w-[1040px] items-center justify-between gap-3 px-4 sm:px-6">
          <div className="flex items-center gap-3">
            {insights && (
              <button
                type="button"
                onClick={() => {
                  setInsights(null);
                  setErrorMessage(null);
                }}
                className="flex h-8 w-8 items-center justify-center rounded-lg border border-line bg-sunken text-fg-2 transition-colors hover:border-line-strong hover:text-fg cursor-pointer"
                aria-label={t('Back to account connection')}
                title={t('Back')}
              >
                <ArrowLeft size={16} />
              </button>
            )}
            <div className="flex items-center gap-2.5">
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-rail text-rail-fg">
                <Compass size={18} weight="bold" aria-hidden="true" />
              </span>
              <span className="font-narrow text-base font-bold tracking-tight text-fg">
                Chess Compass
              </span>
            </div>

            <span className="hidden sm:block h-4 w-px bg-line" aria-hidden="true" />
            <div className="hidden sm:flex items-center gap-2.5 text-xs text-fg-2 tabular-nums">
              <span>{t('Step {n} of 2', { n: activeStep })}</span>
              <span className="flex items-center gap-1" aria-hidden="true">
                <span className="h-1.5 w-5 rounded-full bg-ink" />
                <span
                  className={`h-1.5 w-5 rounded-full transition-colors ${
                    activeStep === 2 ? 'bg-ink' : 'bg-line-strong'
                  }`}
                />
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <div
              role="group"
              aria-label={t('Language')}
              className="inline-flex h-9 items-center rounded-lg border border-line bg-canvas/50 p-0.5"
            >
              {LOCALES.map((l) => {
                const active = locale === l;
                return (
                  <button
                    key={l}
                    type="button"
                    lang={l}
                    title={LOCALE_NAMES[l]}
                    aria-pressed={active}
                    onClick={() => setLocale(l)}
                    className={`h-full rounded-md px-2 text-2xs font-bold uppercase tracking-wide transition-colors cursor-pointer ${
                      active ? 'bg-raised text-fg ring-1 ring-line-strong' : 'text-fg-2 hover:text-fg'
                    }`}
                  >
                    {l.toUpperCase()}
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              onClick={toggleTheme}
              aria-label={theme === 'dark' ? t('Switch to light theme') : t('Switch to dark theme')}
              title={theme === 'dark' ? t('Switch to light theme') : t('Switch to dark theme')}
              className="flex h-9 w-9 items-center justify-center rounded-lg border border-line bg-canvas/50 text-fg-2 transition-colors hover:border-line-strong hover:bg-raised hover:text-fg cursor-pointer"
            >
              {theme === 'dark' ? <Sun size={16} /> : <Moon size={16} />}
            </button>

            {!user ? (
              <button
                type="button"
                onClick={onLogin}
                className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-line-strong bg-surface px-3.5 py-2 text-xs font-semibold text-fg transition-colors hover:border-ink hover:bg-raised hover:text-ink cursor-pointer"
              >
                <SignIn size={15} weight="bold" className="text-ink" aria-hidden="true" />
                <span>{t('I already have an account')}</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={onSkip}
                className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-line-strong bg-surface px-3.5 py-2 text-xs font-semibold text-fg transition-colors hover:border-ink hover:bg-raised cursor-pointer"
              >
                <span className="max-w-[140px] truncate">{user.name}</span>
                <ArrowRight size={14} className="text-fg-2" aria-hidden="true" />
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="mx-auto w-full max-w-[1040px] px-4 py-7 sm:px-6 sm:py-11">
        {!insights ? (
          /* Unified, Equal-Height 2-Pane Scoresheet Container */
          <div className="overflow-hidden rounded-2xl border border-line bg-surface grid grid-cols-1 lg:grid-cols-12">
            {/* Left Pane: Interactive Account Scan Form */}
            <form
              onSubmit={handleAnalyze}
              className="lg:col-span-7 flex flex-col justify-between gap-7 p-6 sm:p-8"
            >
              <div className="space-y-6">
                <div className="space-y-2">
                  <h1 className="font-narrow text-2xl sm:text-3xl font-bold tracking-tight text-fg leading-tight">
                    {t('Let’s see what your games say')}
                  </h1>
                  <p className="max-w-[52ch] text-sm text-fg-2 leading-relaxed">
                    {t('Enter your Lichess or Chess.com username to scan recent public games, spot the openings costing you points, and choose what to train first.')}
                  </p>
                </div>

                <div className="space-y-3.5">
                  <label className="block space-y-1.5">
                    <span className="text-xs font-medium text-fg-2">{t('Lichess username')}</span>
                    <div className="flex items-center gap-3 rounded-full border border-line bg-sunken px-4 py-2.5 transition-colors focus-within:border-ink hover:border-line-strong">
                      <span className="flex items-center pr-2.5 border-r border-line text-fg">
                        <LichessLogoIcon size={19} />
                      </span>
                      <input
                        type="text"
                        value={lichessUsername}
                        onChange={(e) => {
                          setLichessUsername(e.target.value);
                          setErrorMessage(null);
                        }}
                        placeholder={t('e.g. DrNykterstein')}
                        autoComplete="off"
                        spellCheck={false}
                        className="w-full bg-transparent text-sm sm:text-base font-medium text-fg placeholder:text-fg-3 outline-none"
                      />
                    </div>
                  </label>

                  <label className="block space-y-1.5">
                    <span className="text-xs font-medium text-fg-2">{t('Chess.com username')}</span>
                    <div className="flex items-center gap-3 rounded-full border border-line bg-sunken px-4 py-2.5 transition-colors focus-within:border-ink hover:border-line-strong">
                      <span className="flex items-center pr-2.5 border-r border-line">
                        <ChessComLogoIcon size={19} />
                      </span>
                      <input
                        type="text"
                        value={chesscomUsername}
                        onChange={(e) => {
                          setChesscomUsername(e.target.value);
                          setErrorMessage(null);
                        }}
                        placeholder={t('e.g. MagnusCarlsen')}
                        autoComplete="off"
                        spellCheck={false}
                        className="w-full bg-transparent text-sm sm:text-base font-medium text-fg placeholder:text-fg-3 outline-none"
                      />
                    </div>
                  </label>
                </div>

                <p className="flex items-center gap-2 text-xs text-fg-2">
                  <Check size={15} weight="bold" className="shrink-0 text-win" aria-hidden="true" />
                  <span>{t('Only your public games are scanned. We never ask for a password.')}</span>
                </p>

                {errorMessage && (
                  <div
                    role="alert"
                    className="flex items-start gap-2.5 rounded-lg border border-loss/40 bg-loss/10 px-3.5 py-2.5 text-xs text-loss"
                  >
                    <WarningCircle size={16} weight="bold" className="mt-0.5 shrink-0" aria-hidden="true" />
                    <span>{errorMessage}</span>
                  </div>
                )}

                {statusMessage && isAnalyzing && (
                  <div className="flex items-center gap-2.5 rounded-lg border border-line bg-sunken px-3.5 py-2.5 text-xs text-fg-2">
                    <CircleNotch size={16} weight="bold" className="shrink-0 animate-spin text-ink" aria-hidden="true" />
                    <span>{statusMessage}</span>
                  </div>
                )}

                <button
                  type="submit"
                  disabled={!hasInput || isAnalyzing}
                  className="flex w-full items-center justify-center gap-2 rounded-full bg-ink px-5 py-3 text-sm font-semibold text-on-ink transition-colors hover:bg-ink-strong disabled:cursor-not-allowed disabled:border disabled:border-line disabled:bg-sunken disabled:text-fg-3 cursor-pointer"
                >
                  {isAnalyzing ? (
                    <>
                      <CircleNotch size={16} weight="bold" className="animate-spin" aria-hidden="true" />
                      <span>{t('Analyzing your games...')}</span>
                    </>
                  ) : (
                    <>
                      <MagnifyingGlass size={16} weight="bold" aria-hidden="true" />
                      <span>{t('Analyze my games')}</span>
                    </>
                  )}
                </button>

                {!user && (
                  <button
                    type="button"
                    onClick={onLogin}
                    className="flex w-full items-center justify-center gap-2 rounded-full border border-line-strong bg-raised px-5 py-2.5 text-sm font-semibold text-fg transition-colors hover:border-ink hover:bg-surface cursor-pointer"
                  >
                    <svg className="h-4 w-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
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
                )}
              </div>

              <div className="grid grid-cols-1 gap-2.5 border-t border-line pt-5 sm:grid-cols-2">
                <button
                  type="button"
                  onClick={onSkip}
                  className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-line-strong bg-canvas/50 px-4 py-2.5 text-xs font-semibold text-fg transition-colors hover:border-ink hover:bg-raised hover:text-ink cursor-pointer"
                >
                  <span>{t('Skip for now')}</span>
                  <ArrowRight size={14} weight="bold" aria-hidden="true" />
                </button>

                <button
                  type="button"
                  onClick={onAlreadyHaveRepertoire}
                  className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-line-strong bg-canvas/50 px-4 py-2.5 text-xs font-semibold text-fg transition-colors hover:border-ink hover:bg-raised hover:text-ink cursor-pointer"
                >
                  <UploadSimple size={15} weight="bold" className="text-ink" aria-hidden="true" />
                  <span>{t('I already have a repertoire')}</span>
                </button>
              </div>
            </form>

            {/* Right Pane: Ruled Tournament Scoresheet Specimen (no nested cards) */}
            <aside
              aria-label={t('Sample scoresheet preview')}
              className="lg:col-span-5 flex flex-col justify-between divide-y divide-line border-t border-line bg-sunken/40 lg:border-t-0 lg:border-l"
            >
              <div className="flex items-center justify-between gap-2 px-6 py-4">
                <h2 className="text-sm font-semibold text-fg">{t('What your scan produces')}</h2>
                <span className="rounded-full border border-line bg-surface px-2.5 py-0.5 text-2xs font-medium text-fg-3">
                  {t('Sample scoresheet')}
                </span>
              </div>

              {/* Ruled Move Sheet Table */}
              <div className="overflow-x-auto">
                <table className="w-full border-collapse text-left text-xs tabular-nums">
                  <thead>
                    <tr className="border-b border-line bg-sunken/70 text-2xs font-medium text-fg-3">
                      <th scope="col" className="w-10 py-2 pl-6 pr-2 font-medium">#</th>
                      <th scope="col" className="px-3 py-2 font-medium">{t('White')}</th>
                      <th scope="col" className="px-3 py-2 font-medium">{t('Black')}</th>
                      <th scope="col" className="py-2 pl-3 pr-6 text-right font-medium">{t('Verdict')}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-line/70">
                    <tr>
                      <td className="py-2 pl-6 pr-2 text-fg-3">1.</td>
                      <td className="px-3 py-2 font-medium text-fg">e4</td>
                      <td className="px-3 py-2 font-medium text-fg">c5</td>
                      <td className="py-2 pl-3 pr-6 text-right text-fg-3">{t('Book')}</td>
                    </tr>
                    <tr>
                      <td className="py-2 pl-6 pr-2 text-fg-3">2.</td>
                      <td className="px-3 py-2 font-medium text-fg">Nf3</td>
                      <td className="px-3 py-2 font-medium text-fg">d6</td>
                      <td className="py-2 pl-3 pr-6 text-right text-fg-3">{t('Book')}</td>
                    </tr>
                    <tr>
                      <td className="py-2 pl-6 pr-2 text-fg-3">3.</td>
                      <td className="px-3 py-2 font-medium text-fg">d4</td>
                      <td className="px-3 py-2 font-medium text-fg">cxd4</td>
                      <td className="py-2 pl-3 pr-6 text-right text-fg-3">{t('Book')}</td>
                    </tr>
                    <tr>
                      <td className="py-2 pl-6 pr-2 text-fg-3">4.</td>
                      <td className="px-3 py-2">
                        <span className="mark-move rounded-xs px-1.5 py-0.5 font-semibold">Bc4</span>
                      </td>
                      <td className="px-3 py-2 font-medium text-fg">Nf6</td>
                      <td className="py-2 pl-3 pr-6 text-right font-semibold text-loss">{t('Leak {n}', { n: '−0.9' })}</td>
                    </tr>
                  </tbody>
                </table>
              </div>

              {/* Sample ECO Breakdown */}
              <div className="flex-1 space-y-4 px-6 py-5">
                <p className="text-xs text-fg-2 leading-relaxed">
                  {t('Games are grouped by ECO opening family so your weakest lines stand out before you build a repertoire:')}
                </p>

                <div className="space-y-3.5">
                  <div className="space-y-1.5">
                    <div className="flex items-baseline justify-between gap-2 text-xs">
                      <span className="font-semibold text-fg truncate">
                        <span className="mr-1.5 text-fg-3 tabular-nums">B20</span>
                        Sicilian Defense
                      </span>
                      <span className="shrink-0 font-semibold text-loss tabular-nums">
                        {t('{pts}/{n} pts ({score}% score)', { pts: '6', n: 18, score: 33 })}
                      </span>
                    </div>
                    <ResultBar wins={5} draws={2} losses={11} height={6} perspective="your" />
                  </div>

                  <div className="space-y-1.5">
                    <div className="flex items-baseline justify-between gap-2 text-xs">
                      <span className="font-semibold text-fg truncate">
                        <span className="mr-1.5 text-fg-3 tabular-nums">C50</span>
                        Italian Game
                      </span>
                      <span className="shrink-0 font-semibold text-win tabular-nums">
                        {t('{pts}/{n} pts ({score}% score)', { pts: '16.5', n: 24, score: 69 })}
                      </span>
                    </div>
                    <ResultBar wins={15} draws={3} losses={6} height={6} perspective="your" />
                  </div>
                </div>
              </div>

              {/* Bottom Workflow Strip */}
              <div className="px-6 py-4 bg-sunken/60 text-xs text-fg-2 flex flex-wrap items-center justify-between gap-2">
                <span>{t('Empty library by default')}</span>
                <span className="text-fg-3" aria-hidden="true">·</span>
                <span>{t('Transposition-aware repertoire')}</span>
                <span className="text-fg-3" aria-hidden="true">·</span>
                <span>{t('FSRS-6 spaced repetition')}</span>
              </div>
            </aside>
          </div>
        ) : (
          /* Step 2: Opening Insights Sheet (no nested cards) */
          <div className="overflow-hidden rounded-2xl border border-line bg-surface divide-y divide-line">
            <div className="flex flex-wrap items-start justify-between gap-6 p-6 sm:p-8">
              <div className="space-y-1.5">
                <h1 className="font-narrow text-2xl sm:text-3xl font-bold tracking-tight text-fg tabular-nums">
                  {tp(insights.totalGames, '{n} recent game analysed', '{n} recent games analysed')}
                </h1>
                <p className="text-sm text-fg-2">
                  {t('Overall score: {score}% from {w} wins, {d} draws and {l} losses.', { score: insights.scorePct, w: insights.wins, d: insights.draws, l: insights.losses })}
                </p>
              </div>

              <div className="w-full sm:w-64 space-y-1.5">
                <ResultBar
                  wins={insights.wins}
                  draws={insights.draws}
                  losses={insights.losses}
                  perspective="your"
                />
                <div className="flex justify-between text-xs tabular-nums text-fg-2">
                  <span className="font-medium text-win">{t('{n} wins', { n: insights.wins })}</span>
                  <span>{t('{n} draws', { n: insights.draws })}</span>
                  <span className="font-medium text-loss">{t('{n} losses', { n: insights.losses })}</span>
                </div>
              </div>
            </div>

            {insights.weakestOpenings.length > 0 ? (
              <div>
                <div className="px-6 py-3 bg-sunken/50 border-b border-line flex items-center justify-between text-xs">
                  <h2 className="font-semibold text-fg">{t('Openings where you drop the most points')}</h2>
                  <span className="text-fg-3 tabular-nums">{t('Ranked by score')}</span>
                </div>
                <div className="divide-y divide-line">
                  {insights.weakestOpenings.map((op) => {
                    const opScore = formatChessScore(op.wins, op.draws, op.losses);
                    return (
                    <div
                      key={op.key}
                      className="flex items-center justify-between gap-4 px-6 py-3.5 text-xs"
                    >
                      <div className="min-w-0 flex items-center gap-3">
                        <span
                          className={`h-3 w-3 shrink-0 rounded-full border ${
                            op.color === 'white'
                              ? 'bg-side-w border-line-strong'
                              : 'bg-side-b border-line-strong'
                          }`}
                          title={op.color === 'white' ? t('Playing White') : t('Playing Black')}
                        />
                        <div className="min-w-0">
                          <p className="font-semibold text-fg truncate">
                            <span className="mr-1.5 text-fg-3 tabular-nums">{op.eco}</span>
                            {op.name}
                          </p>
                          <p className="mt-0.5 text-fg-2 truncate tabular-nums">
                            {op.color === 'white' ? t('As White') : t('As Black')} · {tp(op.games, '{n} game', '{n} games')} ({t('{w}W / {d}D / {l}L', { w: op.wins, d: op.draws, l: op.losses })})
                          </p>
                        </div>
                      </div>
                      <span className="shrink-0 rounded-md bg-loss/15 px-2.5 py-1 text-xs font-semibold text-loss tabular-nums">
                        {t('{pts}/{n} pts ({score}% score)', {
                          pts: opScore.pointsText,
                          n: opScore.total,
                          score: op.scorePct,
                        })}
                      </span>
                    </div>
                    );
                  })}
                </div>
              </div>
            ) : (
              <div className="px-6 py-8 text-sm text-fg-2">
                {t('No major opening leaks stood out in this sample. Build a repertoire from your games or browse the Library to start drilling.')}
              </div>
            )}

            <div className="grid grid-cols-1 gap-2.5 bg-sunken/35 p-6 sm:grid-cols-2 lg:grid-cols-4">
              <button
                type="button"
                onClick={onOpenBuildFromGames}
                className="inline-flex items-center justify-center gap-2 rounded-lg bg-ink px-4 py-2.5 text-sm font-semibold text-on-ink transition-colors hover:bg-ink-strong cursor-pointer"
              >
                <Sparkle size={16} weight="fill" aria-hidden="true" />
                <span>{t('Build from my games')}</span>
              </button>
              <button
                type="button"
                onClick={onOpenLibrary}
                className="inline-flex items-center justify-center gap-2 rounded-lg border border-line-strong bg-surface px-4 py-2.5 text-sm font-semibold text-fg transition-colors hover:border-ink hover:bg-raised cursor-pointer"
              >
                <BookOpen size={16} weight="bold" className="text-ink" aria-hidden="true" />
                <span>{t('Browse Library')}</span>
              </button>
              <button
                type="button"
                onClick={onOpenScout}
                className="inline-flex items-center justify-center gap-2 rounded-lg border border-line-strong bg-surface px-4 py-2.5 text-sm font-semibold text-fg transition-colors hover:border-ink hover:bg-raised cursor-pointer"
              >
                <Crosshair size={16} weight="bold" className="text-ink" aria-hidden="true" />
                <span>{t('Open Scout')}</span>
              </button>
              <button
                type="button"
                onClick={onSkip}
                className="inline-flex items-center justify-center gap-2 rounded-lg border border-line-strong bg-surface px-4 py-2.5 text-sm font-semibold text-fg-2 transition-colors hover:border-ink hover:text-fg cursor-pointer"
              >
                <span>{t('Go to workspace')}</span>
                <ArrowRight size={15} weight="bold" aria-hidden="true" />
              </button>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
