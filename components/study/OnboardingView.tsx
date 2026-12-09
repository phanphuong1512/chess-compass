'use client';

import React, { useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Check,
  Loader2,
  LogIn,
  Search,
  Sparkles,
  Upload,
  UserSearch,
  AlertCircle,
} from 'lucide-react';
import { Compass } from '@phosphor-icons/react';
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
  const [lichessUsername, setLichessUsername] = useState('');
  const [chesscomUsername, setChesscomUsername] = useState('');
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [insights, setInsights] = useState<OnboardingInsightsSummary | null>(null);

  const hasInput = lichessUsername.trim().length > 0 || chesscomUsername.trim().length > 0;
  const activeStep = insights ? 2 : 1;

  const handleAnalyze = async (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!hasInput || isAnalyzing) return;

    setIsAnalyzing(true);
    setErrorMessage(null);
    setStatusMessage('Fetching your recent public games...');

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
                err instanceof Error ? err.message : `Could not fetch Lichess games for ${lichessUsername.trim()}`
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
                err instanceof Error ? err.message : `Could not fetch Chess.com games for ${chesscomUsername.trim()}`
              );
            })
        );
      }

      await Promise.all(tasks);

      if (fetchedGames.length === 0) {
        setErrorMessage(
          errors.length > 0
            ? errors.join(' · ')
            : 'No public games were found for that username. Please check the spelling and try again.'
        );
        return;
      }

      setStatusMessage(`Analyzing ${fetchedGames.length} games against 3,865 ECO openings...`);
      persistConnectedAccounts(lichessUsername, chesscomUsername);
      const summary = summarizeOpeningInsights(fetchedGames, [
        lichessUsername,
        chesscomUsername,
      ]);
      setInsights(summary);
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'Failed to analyze games.');
    } finally {
      setIsAnalyzing(false);
      setStatusMessage(null);
    }
  };

  return (
    <div className="min-h-screen w-full bg-canvas text-fg flex flex-col">
      {/* Scoresheet Header */}
      <header className="border-b border-line bg-surface">
        <div className="mx-auto flex h-14 w-full max-w-[960px] items-center justify-between gap-4 px-4 sm:px-6">
          <div className="flex items-center gap-2.5">
            {insights && (
              <button
                type="button"
                onClick={() => {
                  setInsights(null);
                  setErrorMessage(null);
                }}
                className="flex h-8 w-8 items-center justify-center rounded-lg border border-line bg-sunken text-fg-2 transition-colors hover:border-line-strong hover:text-fg cursor-pointer"
                aria-label="Back to username input"
                title="Back"
              >
                <ArrowLeft className="h-4 w-4" />
              </button>
            )}
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-rail text-rail-fg">
              <Compass size={18} weight="bold" aria-hidden="true" />
            </span>
            <span className="font-narrow text-base font-bold tracking-tight text-fg">
              Chess Compass
            </span>
          </div>

          <nav aria-label="Onboarding progress" className="hidden sm:flex items-center gap-2 text-xs tabular-nums">
            <span
              className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 font-medium ${
                activeStep === 1 ? 'bg-ink text-on-ink' : 'bg-sunken text-fg-2'
              }`}
            >
              <span>1.</span>
              <span>Connect accounts</span>
            </span>
            <span className="text-fg-3">/</span>
            <span
              className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 font-medium ${
                activeStep === 2 ? 'bg-ink text-on-ink' : 'bg-sunken text-fg-3'
              }`}
            >
              <span>2.</span>
              <span>Opening insights</span>
            </span>
          </nav>

          {!user ? (
            <button
              type="button"
              onClick={onLogin}
              className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-line-strong bg-surface px-3.5 py-2 text-xs font-semibold text-fg transition-colors hover:border-ink hover:bg-raised hover:text-ink cursor-pointer"
            >
              <LogIn className="h-3.5 w-3.5 text-ink" aria-hidden="true" />
              <span>I already have an account</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={onSkip}
              className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-line-strong bg-surface px-3.5 py-2 text-xs font-semibold text-fg transition-colors hover:border-ink hover:bg-raised cursor-pointer"
            >
              <span className="max-w-[140px] truncate">{user.name}</span>
              <ArrowRight className="h-3.5 w-3.5 text-fg-2" aria-hidden="true" />
            </button>
          )}
        </div>
      </header>

      {/* Main Content */}
      <main className="mx-auto flex w-full max-w-[960px] flex-1 flex-col justify-center px-4 py-8 sm:px-6 sm:py-12">
        {!insights ? (
          <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[minmax(0,1.25fr)_minmax(0,0.85fr)]">
            {/* Left Card: Account Scan Form */}
            <form
              onSubmit={handleAnalyze}
              className="rounded-xl border border-line bg-surface p-5 sm:p-6 space-y-5"
            >
              <div className="space-y-1.5">
                <h1 className="font-narrow text-2xl sm:text-3xl font-bold tracking-tight text-fg leading-tight">
                  Let&apos;s get some insight about you
                </h1>
                <p className="text-sm text-fg-2 leading-relaxed">
                  Enter your Lichess or Chess.com username to scan recent public games, spot your weakest openings, and decide what to train first.
                </p>
              </div>

              <div className="space-y-3">
                <label className="block space-y-1.5">
                  <span className="text-xs font-medium text-fg-2">Lichess username</span>
                  <div className="flex items-center gap-3 rounded-lg border border-line bg-sunken px-3.5 py-2.5 transition-colors focus-within:border-ink hover:border-line-strong">
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-line bg-surface text-fg">
                      <LichessLogoIcon size={18} />
                    </span>
                    <input
                      type="text"
                      value={lichessUsername}
                      onChange={(e) => {
                        setLichessUsername(e.target.value);
                        setErrorMessage(null);
                      }}
                      placeholder="e.g. DrNykterstein"
                      autoComplete="off"
                      spellCheck={false}
                      className="w-full bg-transparent text-sm sm:text-base font-medium text-fg placeholder:text-fg-3/70 outline-none"
                    />
                  </div>
                </label>

                <label className="block space-y-1.5">
                  <span className="text-xs font-medium text-fg-2">Chess.com username</span>
                  <div className="flex items-center gap-3 rounded-lg border border-line bg-sunken px-3.5 py-2.5 transition-colors focus-within:border-ink hover:border-line-strong">
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-line bg-surface">
                      <ChessComLogoIcon size={18} />
                    </span>
                    <input
                      type="text"
                      value={chesscomUsername}
                      onChange={(e) => {
                        setChesscomUsername(e.target.value);
                        setErrorMessage(null);
                      }}
                      placeholder="e.g. MagnusCarlsen"
                      autoComplete="off"
                      spellCheck={false}
                      className="w-full bg-transparent text-sm sm:text-base font-medium text-fg placeholder:text-fg-3/70 outline-none"
                    />
                  </div>
                </label>
              </div>

              <p className="flex items-center gap-2 text-xs text-fg-2">
                <Check className="h-4 w-4 shrink-0 text-win" aria-hidden="true" />
                <span>Only your public games are scanned. We never ask for a password.</span>
              </p>

              {errorMessage && (
                <div
                  role="alert"
                  className="flex items-start gap-2.5 rounded-lg border border-loss/40 bg-loss/10 px-3.5 py-2.5 text-xs text-loss"
                >
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>{errorMessage}</span>
                </div>
              )}

              {statusMessage && isAnalyzing && (
                <div className="flex items-center gap-2.5 rounded-lg border border-line bg-sunken px-3.5 py-2.5 text-xs text-fg-2">
                  <Loader2 className="h-4 w-4 shrink-0 animate-spin text-ink" aria-hidden="true" />
                  <span>{statusMessage}</span>
                </div>
              )}

              <button
                type="submit"
                disabled={!hasInput || isAnalyzing}
                className="flex w-full items-center justify-center gap-2 rounded-lg bg-ink px-5 py-3 text-sm font-semibold text-on-ink transition-colors hover:bg-ink-strong disabled:cursor-not-allowed disabled:opacity-45 cursor-pointer"
              >
                {isAnalyzing ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                    <span>Analyzing your games...</span>
                  </>
                ) : (
                  <>
                    <Search className="h-4 w-4" aria-hidden="true" />
                    <span>Analyze my games</span>
                  </>
                )}
              </button>

              <div className="flex flex-wrap items-center gap-2.5 border-t border-line pt-4">
                <button
                  type="button"
                  onClick={onSkip}
                  className="inline-flex flex-1 min-w-[140px] items-center justify-center gap-1.5 rounded-lg border border-line-strong bg-surface px-4 py-2.5 text-xs font-semibold text-fg transition-colors hover:border-ink hover:bg-raised hover:text-ink cursor-pointer"
                >
                  <span>Skip for now</span>
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </button>

                <button
                  type="button"
                  onClick={onAlreadyHaveRepertoire}
                  className="inline-flex flex-1 min-w-[180px] items-center justify-center gap-1.5 rounded-lg border border-line-strong bg-surface px-4 py-2.5 text-xs font-semibold text-fg transition-colors hover:border-ink hover:bg-raised hover:text-ink cursor-pointer"
                >
                  <Upload className="h-3.5 w-3.5 text-ink" aria-hidden="true" />
                  <span>I already have a repertoire</span>
                </button>
              </div>
            </form>

            {/* Right Card: Scoresheet Preview */}
            <aside className="rounded-xl border border-line bg-surface p-5 space-y-4">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-sm font-semibold text-fg">How Chess Compass prepares you</h2>
                <span className="rounded-md bg-sunken px-2 py-0.5 text-2xs font-medium text-fg-3 tabular-nums">
                  Scoresheet
                </span>
              </div>

              <div className="rounded-lg border border-line bg-sunken p-3 space-y-2">
                <div className="grid grid-cols-[2rem_1fr_1fr] gap-x-2 gap-y-1 text-xs tabular-nums">
                  <span className="text-fg-3">1.</span>
                  <span className="font-medium text-fg">e4</span>
                  <span className="font-medium text-fg">c5</span>
                  <span className="text-fg-3">2.</span>
                  <span className="font-medium text-fg">Nf3</span>
                  <span className="font-medium text-fg">d6</span>
                  <span className="text-fg-3">3.</span>
                  <span className="mark-move rounded px-1 font-semibold w-fit">d4</span>
                  <span className="font-medium text-fg">cxd4</span>
                </div>
                <p className="text-2xs text-fg-3 border-t border-line pt-2">
                  Key deviations and opening leaks are highlighted like a tournament scoresheet.
                </p>
              </div>

              <ol className="space-y-3 text-xs">
                <li className="flex items-start gap-3">
                  <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-md bg-sunken border border-line font-semibold text-fg-2 tabular-nums">
                    1
                  </span>
                  <div>
                    <p className="font-semibold text-fg">Spot opening leaks</p>
                    <p className="mt-0.5 text-fg-2">
                      Group recent games by ECO family and rank where you drop the most points.
                    </p>
                  </div>
                </li>
                <li className="flex items-start gap-3">
                  <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-md bg-sunken border border-line font-semibold text-fg-2 tabular-nums">
                    2
                  </span>
                  <div>
                    <p className="font-semibold text-fg">Build your repertoire</p>
                    <p className="mt-0.5 text-fg-2">
                      Start empty and add only what you play — from your games, Library courses, or PGN.
                    </p>
                  </div>
                </li>
                <li className="flex items-start gap-3">
                  <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-md bg-sunken border border-line font-semibold text-fg-2 tabular-nums">
                    3
                  </span>
                  <div>
                    <p className="font-semibold text-fg">Drill with FSRS-6</p>
                    <p className="mt-0.5 text-fg-2">
                      Review due positions on an adaptive spaced-repetition schedule before games.
                    </p>
                  </div>
                </li>
              </ol>
            </aside>
          </div>
        ) : (
          /* Step 2: Instant Opening Insights Summary */
          <div className="space-y-4">
            <section className="rounded-xl border border-line bg-surface p-5 sm:p-6 space-y-5">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <h1 className="font-narrow text-2xl sm:text-3xl font-bold tracking-tight text-fg tabular-nums">
                    {insights.totalGames} recent games analyzed
                  </h1>
                  <p className="mt-1 text-sm text-fg-2">
                    Your recent score across these games is{' '}
                    <span className="font-semibold text-fg tabular-nums">{insights.scorePct}%</span>{' '}
                    ({insights.wins} wins, {insights.draws} draws, {insights.losses} losses).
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
                    <span className="font-medium text-win">{insights.wins} wins</span>
                    <span>{insights.draws} draws</span>
                    <span className="font-medium text-loss">{insights.losses} losses</span>
                  </div>
                </div>
              </div>

              {insights.weakestOpenings.length > 0 ? (
                <div className="space-y-2.5">
                  <h2 className="text-sm font-semibold text-fg">
                    Openings where you drop the most points
                  </h2>
                  <div className="divide-y divide-line overflow-hidden rounded-lg border border-line bg-canvas/40">
                    {insights.weakestOpenings.map((op) => (
                      <div
                        key={op.key}
                        className="flex items-center justify-between gap-3 px-4 py-3 text-xs"
                      >
                        <div className="min-w-0 flex items-center gap-3">
                          <span
                            className={`h-3 w-3 shrink-0 rounded-full border ${
                              op.color === 'white'
                                ? 'bg-side-w border-line-strong'
                                : 'bg-side-b border-line-strong'
                            }`}
                            title={`Playing as ${op.color}`}
                          />
                          <div className="min-w-0">
                            <p className="font-semibold text-fg truncate">
                              <span className="mr-1.5 text-fg-3 tabular-nums">{op.eco}</span>
                              {op.name}
                            </p>
                            <p className="mt-0.5 text-fg-2 truncate tabular-nums">
                              As {op.color} · {op.games} {op.games === 1 ? 'game' : 'games'} ({op.wins}W / {op.draws}D / {op.losses}L)
                            </p>
                          </div>
                        </div>
                        <span className="shrink-0 rounded-md bg-loss/15 px-2.5 py-1 text-xs font-semibold text-loss tabular-nums">
                          {op.scorePct}%
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              ) : (
                <p className="rounded-lg border border-dashed border-line-strong p-4 text-sm text-fg-2">
                  No major opening leaks stood out in this sample. Build a repertoire from your games or browse the Library to start drilling.
                </p>
              )}
            </section>

            {/* Next Step CTAs */}
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
              <button
                type="button"
                onClick={onOpenBuildFromGames}
                className="inline-flex items-center justify-center gap-2 rounded-lg bg-ink px-4 py-3 text-sm font-semibold text-on-ink transition-colors hover:bg-ink-strong cursor-pointer"
              >
                <Sparkles className="h-4 w-4" aria-hidden="true" />
                <span>Build from my games</span>
              </button>
              <button
                type="button"
                onClick={onOpenLibrary}
                className="inline-flex items-center justify-center gap-2 rounded-lg border border-line-strong bg-surface px-4 py-3 text-sm font-semibold text-fg transition-colors hover:border-ink hover:bg-raised cursor-pointer"
              >
                <BookOpen className="h-4 w-4 text-ink" aria-hidden="true" />
                <span>Browse Library</span>
              </button>
              <button
                type="button"
                onClick={onOpenScout}
                className="inline-flex items-center justify-center gap-2 rounded-lg border border-line-strong bg-surface px-4 py-3 text-sm font-semibold text-fg transition-colors hover:border-ink hover:bg-raised cursor-pointer"
              >
                <UserSearch className="h-4 w-4 text-ink" aria-hidden="true" />
                <span>Open Scout</span>
              </button>
              <button
                type="button"
                onClick={onSkip}
                className="inline-flex items-center justify-center gap-2 rounded-lg border border-line-strong bg-surface px-4 py-3 text-sm font-semibold text-fg-2 transition-colors hover:border-line-strong hover:text-fg cursor-pointer"
              >
                <span>Go to workspace</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
