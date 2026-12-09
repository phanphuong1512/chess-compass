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
import {
  LichessLogoIcon,
  ChessComLogoIcon,
  OnboardingCoachMascot,
} from '@/components/icons/PlatformIcons';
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
  const progressPct = insights ? 100 : isAnalyzing ? 70 : 35;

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
      {/* Top Progress Header */}
      <header className="w-full max-w-[760px] mx-auto px-4 sm:px-6 pt-5 pb-4 flex items-center gap-4">
        <button
          type="button"
          onClick={() => {
            if (insights) {
              setInsights(null);
              setErrorMessage(null);
            } else {
              onSkip();
            }
          }}
          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-line bg-surface text-fg-2 hover:border-line-strong hover:text-fg transition-colors cursor-pointer"
          aria-label={insights ? 'Back to username input' : 'Exit onboarding'}
          title={insights ? 'Back' : 'Go to workspace'}
        >
          <ArrowLeft className="h-4 w-4" />
        </button>

        <div className="flex-1 h-2 rounded-full bg-sunken overflow-hidden border border-line/60">
          <div
            className="h-full rounded-full bg-warn transition-all duration-500 ease-out"
            style={{ width: `${progressPct}%` }}
          />
        </div>

        {!user ? (
          <button
            type="button"
            onClick={onLogin}
            className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-line-strong bg-surface px-3.5 py-2 text-xs font-semibold text-fg hover:border-ink hover:bg-raised hover:text-ink transition-colors cursor-pointer"
          >
            <LogIn className="h-3.5 w-3.5 text-ink" aria-hidden="true" />
            <span>I already have an account</span>
          </button>
        ) : (
          <button
            type="button"
            onClick={onSkip}
            className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-line-strong bg-surface px-3.5 py-2 text-xs font-semibold text-fg hover:border-ink hover:bg-raised transition-colors cursor-pointer"
          >
            <span className="max-w-[140px] truncate">{user.name}</span>
            <ArrowRight className="h-3.5 w-3.5 text-fg-2" aria-hidden="true" />
          </button>
        )}
      </header>

      {/* Main Content Container */}
      <main className="flex-1 w-full max-w-[760px] mx-auto px-4 sm:px-6 pb-8 flex flex-col justify-between gap-6">
        {!insights ? (
          <form onSubmit={handleAnalyze} className="space-y-4">
            {/* Hero Card */}
            <section className="rounded-2xl border border-line bg-surface p-5 sm:p-6 flex items-center gap-5">
              <div className="shrink-0 flex h-16 w-16 sm:h-20 sm:w-20 items-center justify-center rounded-2xl bg-sunken border border-line">
                <OnboardingCoachMascot size={62} />
              </div>

              <div className="min-w-0 space-y-1">
                <p className="text-2xs font-bold uppercase tracking-[0.14em] text-warn">
                  Game import
                </p>
                <h1 className="font-narrow text-2xl sm:text-3xl font-extrabold tracking-tight text-fg leading-tight">
                  Let&apos;s get some insight about you
                </h1>
                <p className="text-xs sm:text-sm text-fg-2 leading-relaxed">
                  We&apos;ll spot the openings where you lose most and recommend what to train.
                </p>
              </div>
            </section>

            {/* Lichess Username Card */}
            <label className="group flex items-center gap-4 rounded-2xl border border-line bg-surface px-4 py-3.5 transition-colors focus-within:border-ink hover:border-line-strong cursor-text">
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-sunken border border-line text-fg">
                <LichessLogoIcon size={22} />
              </span>
              <div className="min-w-0 flex-1">
                <span className="block text-2xs font-bold uppercase tracking-wider text-fg-3">
                  Lichess username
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
                  className="mt-0.5 w-full bg-transparent text-base font-medium text-fg placeholder:text-fg-3/70 outline-none"
                />
              </div>
            </label>

            {/* Chess.com Username Card */}
            <label className="group flex items-center gap-4 rounded-2xl border border-line bg-surface px-4 py-3.5 transition-colors focus-within:border-ink hover:border-line-strong cursor-text">
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-sunken border border-line">
                <ChessComLogoIcon size={22} />
              </span>
              <div className="min-w-0 flex-1">
                <span className="block text-2xs font-bold uppercase tracking-wider text-fg-3">
                  Chess.com username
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
                  className="mt-0.5 w-full bg-transparent text-base font-medium text-fg placeholder:text-fg-3/70 outline-none"
                />
              </div>
            </label>

            {/* Trust line */}
            <p className="flex items-center gap-2 px-1 text-xs text-fg-2">
              <Check className="h-4 w-4 shrink-0 text-win" aria-hidden="true" />
              <span>Only your public games are scanned. We never ask for a password.</span>
            </p>

            {/* Error or Status Banner */}
            {errorMessage && (
              <div
                role="alert"
                className="flex items-start gap-2.5 rounded-xl border border-loss/40 bg-loss/10 px-4 py-3 text-xs text-loss"
              >
                <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" aria-hidden="true" />
                <span>{errorMessage}</span>
              </div>
            )}

            {statusMessage && isAnalyzing && (
              <div className="flex items-center gap-2.5 rounded-xl border border-line bg-surface px-4 py-3 text-xs text-fg-2">
                <Loader2 className="h-4 w-4 animate-spin text-ink shrink-0" aria-hidden="true" />
                <span>{statusMessage}</span>
              </div>
            )}
          </form>
        ) : (
          /* Step 2: Instant Opening Insights Summary */
          <div className="space-y-4">
            <section className="rounded-2xl border border-line bg-surface p-5 sm:p-6 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="text-2xs font-bold uppercase tracking-[0.14em] text-win">
                    Insight ready
                  </p>
                  <h2 className="font-narrow text-2xl font-extrabold text-fg">
                    {insights.totalGames} recent games analyzed
                  </h2>
                </div>
                <div className="flex items-center gap-3 rounded-xl border border-line bg-sunken px-3.5 py-2 text-xs font-mono tabular-nums">
                  <span className="text-win font-bold">{insights.wins}W</span>
                  <span className="text-fg-3">{insights.draws}D</span>
                  <span className="text-loss font-bold">{insights.losses}L</span>
                  <span className="border-l border-line pl-3 font-bold text-fg">
                    {insights.scorePct}% score
                  </span>
                </div>
              </div>

              {insights.weakestOpenings.length > 0 ? (
                <div className="space-y-2">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-fg-3">
                    Openings where you drop the most points
                  </h3>
                  <div className="divide-y divide-line rounded-xl border border-line bg-canvas/50 overflow-hidden">
                    {insights.weakestOpenings.map((op) => (
                      <div
                        key={op.key}
                        className="flex items-center justify-between gap-3 px-3.5 py-2.5 text-xs"
                      >
                        <div className="min-w-0 flex items-center gap-2.5">
                          <span
                            className={`h-2.5 w-2.5 shrink-0 rounded-full border ${
                              op.color === 'white'
                                ? 'bg-side-w border-line-strong'
                                : 'bg-side-b border-line-strong'
                            }`}
                            title={`Playing as ${op.color}`}
                          />
                          <div className="min-w-0">
                            <p className="font-semibold text-fg truncate">
                              <span className="font-mono text-warn mr-1.5">{op.eco}</span>
                              {op.name}
                            </p>
                            <p className="text-2xs text-fg-3 truncate">
                              As {op.color} · {op.games} {op.games === 1 ? 'game' : 'games'} ({op.wins}W / {op.draws}D / {op.losses}L)
                            </p>
                          </div>
                        </div>
                        <span className="shrink-0 rounded-md bg-loss/15 px-2 py-0.5 font-mono text-xs font-bold text-loss tabular-nums">
                          {op.scorePct}%
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              ) : (
                <p className="text-sm text-fg-2">
                  Great form — no clear opening weaknesses stood out in this sample. You can build a repertoire from these games or explore the full library.
                </p>
              )}
            </section>

            {/* Next Step CTAs */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <button
                type="button"
                onClick={onOpenBuildFromGames}
                className="flex items-center justify-center gap-2 rounded-xl bg-warn px-4 py-3 text-sm font-bold text-stone-950 hover:brightness-105 transition-all cursor-pointer"
              >
                <Sparkles className="h-4 w-4" aria-hidden="true" />
                <span>Build repertoire from my games</span>
              </button>
              <button
                type="button"
                onClick={onOpenLibrary}
                className="flex items-center justify-center gap-2 rounded-xl border border-line-strong bg-surface px-4 py-3 text-sm font-semibold text-fg hover:border-ink hover:bg-raised transition-colors cursor-pointer"
              >
                <BookOpen className="h-4 w-4 text-ink" aria-hidden="true" />
                <span>Browse Opening Library</span>
              </button>
              <button
                type="button"
                onClick={onOpenScout}
                className="flex items-center justify-center gap-2 rounded-xl border border-line-strong bg-surface px-4 py-3 text-sm font-semibold text-fg hover:border-ink hover:bg-raised transition-colors cursor-pointer"
              >
                <UserSearch className="h-4 w-4 text-ink" aria-hidden="true" />
                <span>Open Self-Analysis Scout</span>
              </button>
              <button
                type="button"
                onClick={onSkip}
                className="flex items-center justify-center gap-2 rounded-xl border border-line bg-sunken px-4 py-3 text-sm font-semibold text-fg-2 hover:border-line-strong hover:text-fg transition-colors cursor-pointer"
              >
                <span>Go to workspace</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          </div>
        )}
      </main>

      {/* Bottom Sticky Footer (Step 1) */}
      {!insights && (
        <footer className="border-t border-line bg-surface/90 backdrop-blur-sm">
          <div className="w-full max-w-[760px] mx-auto px-4 sm:px-6 py-4 space-y-3">
            <button
              type="button"
              onClick={() => handleAnalyze()}
              disabled={!hasInput || isAnalyzing}
              className="w-full flex items-center justify-center gap-2 rounded-full bg-warn px-6 py-3.5 text-sm font-extrabold text-stone-950 transition-all hover:brightness-105 active:scale-[0.99] disabled:opacity-45 disabled:cursor-not-allowed cursor-pointer"
            >
              {isAnalyzing ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                  <span>Analyzing your games...</span>
                </>
              ) : (
                <>
                  <Search className="h-4 w-4 stroke-[2.5]" aria-hidden="true" />
                  <span>Analyze my games</span>
                </>
              )}
            </button>

            <div className="flex flex-wrap items-center justify-center gap-3">
              <button
                type="button"
                onClick={onSkip}
                className="inline-flex items-center gap-1.5 rounded-xl border border-line-strong bg-canvas px-4 py-2 text-xs font-semibold text-fg hover:border-ink hover:bg-raised hover:text-ink transition-colors cursor-pointer"
              >
                <span>Skip for now</span>
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </button>

              <button
                type="button"
                onClick={onAlreadyHaveRepertoire}
                className="inline-flex items-center gap-1.5 rounded-xl border border-line-strong bg-canvas px-4 py-2 text-xs font-semibold text-fg hover:border-ink hover:bg-raised hover:text-ink transition-colors cursor-pointer"
              >
                <Upload className="h-3.5 w-3.5 text-ink" aria-hidden="true" />
                <span>I already have a repertoire</span>
              </button>
            </div>
          </div>
        </footer>
      )}
    </div>
  );
}
