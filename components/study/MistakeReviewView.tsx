'use client';

import PageHeader from '@/components/study/PageHeader';
import { errorText, tk } from '@/lib/i18n';
import { useI18n } from '@/components/i18n/I18nProvider';
import React, { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react';
import {
  clearMistakeScanError,
  getMistakeScanSnapshot,
  maybeAutoScanMistakes,
  restoreScannedEvals,
  startMistakeBackgroundScan,
  subscribeMistakeScan,
} from '@/lib/chess/mistakeScanStore';
import { Chess, type Square } from 'chess.js';
import {
  AlertTriangle,
  CheckCircle2,
  ChevronRight,
  Cpu,
  ExternalLink,
  FileText,
  Flag,
  Lightbulb,
  Loader2,
  RotateCcw,
  Search,
  XCircle,
  RefreshCw,
  SlidersHorizontal,
} from 'lucide-react';
import ChessBoard from '@/components/study/ChessBoard';
import type { EngineTopLine } from '@/lib/chess/stockfish';
import LiveEngineBar from '@/components/study/LiveEngineBar';
import { ClassificationIcon } from '@/components/icons/MoveClassificationIcons';
import { loadMyName } from '@/components/study/useOpponentDossier';
import { analyzeMoveHeuristics } from '@/lib/chess/moveInsights';
import { acceptedMistakeMovesFromLines, collectMistakes, hasEvals, isAfterEvalAcceptable, type PlayerMistake } from '@/lib/chess/mistakes';
import { clearPractice, dueMistakes, peekPractice, recordTry } from '@/lib/chess/mistakeDeck';
import { THEMES, THEME_IDS, themeOf, type ThemeId } from '@/lib/chess/mistakeThemes';
import { type IndexedOpponentSample } from '@/lib/chess/opponentScout';
import {
  CONNECTED_ACCOUNTS_EVENT,
  CONNECTED_ACCOUNTS_KEY,
  LEGACY_ACCOUNTS_KEY,
  addConnectedAccounts,
  readConnectedAccounts,
  toPlayerAccounts,
} from '@/lib/chess/connectedAccounts';
import { useAuth } from '@/lib/auth/useAuth';
import { limitsFor } from '@/lib/billing/plans';
import {
  accountKey,
  accountsLabel,
  fetchAndIndexSources,
  parseAccounts,
  platformLabel,
  sampleAccounts,
  samplePgnPlayer,
  type PlayerAccount,
} from '@/lib/chess/playerAccounts';
import AccountListInput, { AccountChips, useAccountList, type PgnSource } from '@/components/study/AccountListInput';
import { pgnSample } from '@/lib/chess/pgnGames';
import { DEFAULT_SCOUT_FILTERS, TIME_CLASSES, describeFilters, filtersProblem, normalizeFilters, type ScoutFilters, type TimeClass } from '@/lib/chess/scoutFilters';
import ScoutFiltersInline, { RatedOnlyCheckbox } from '@/components/study/ScoutFiltersInline';
import AccountsPopover from '@/components/study/AccountsPopover';

const ACCOUNT_KEY = 'cc_mistake_account';
const SOLVED_KEY = 'cc_mistakes_solved';
const SCAN_GAMES = 10;
const SCAN_PLIES = 80;
const FILTERS_KEY = 'cc_mistake_filters';
const SIZE_KEY = 'cc_mistake_size';
type MistakeSize = 100 | 250 | 500;
const MISTAKE_SIZES: MistakeSize[] = [100, 250, 500];
const MAX_GAMES: MistakeSize = 100;
/** Same filters as Scout; three months of games by default. */
const DEFAULT_MISTAKE_FILTERS: ScoutFilters = { ...DEFAULT_SCOUT_FILTERS, period: '3m' };

type Phase = 'asking' | 'wrong' | 'hinted' | 'solved' | 'solution';
type ClassFilter = 'all' | TimeClass;
/** A fixed set to work through: what is due, or positions handed over from Statistics. */
interface Deck {
  label: string | null;
  mistakes: PlayerMistake[];
  done: Set<string>;
  finished?: boolean;
}

const fmtDate = (iso: string, tag: string) => {
  const ms = Date.parse(iso);
  return Number.isNaN(ms) ? iso : new Intl.DateTimeFormat(tag, { day: 'numeric', month: 'short', year: 'numeric' }).format(ms);
};
const PHASE_LABELS = { opening: tk('opening'), middlegame: tk('middlegame'), endgame: tk('endgame') } as const;
const SEVERITY_LABELS = { inaccuracy: tk('inaccuracy'), mistake: tk('mistake'), blunder: tk('blunder') } as const;

function sanOf(fen: string, uci: string): string | null {
  try {
    const c = new Chess(fen);
    const m = c.move({ from: uci.slice(0, 2), to: uci.slice(2, 4), promotion: uci.length > 4 ? uci[4] : undefined });
    return m?.san ?? null;
  } catch {
    return null;
  }
}

/** Prefer linked accounts configured in Settings; fall back to head-to-head usernames if empty. */
function savedNames(): PlayerAccount[] {
  const linked = toPlayerAccounts(readConnectedAccounts());
  if (linked.length > 0) return linked;
  return parseAccounts([
    { platform: 'chesscom', username: loadMyName('chesscom') },
    { platform: 'lichess', username: loadMyName('lichess') },
  ]);
}

export default function MistakeReviewView() {
  const { t, tp, tag } = useI18n();
  const accountList = useAccountList(ACCOUNT_KEY, savedNames);
  const { user } = useAuth();
  const [filters, setFiltersState] = useState<ScoutFilters>(DEFAULT_MISTAKE_FILTERS);
  const [size, setSizeState] = useState<MistakeSize>(MAX_GAMES);
  const [filtersReady, setFiltersReady] = useState(false);
  const [sample, setSample] = useState<IndexedOpponentSample | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const { evalOverrides, scan, scanError } = useSyncExternalStore(
    subscribeMistakeScan,
    getMistakeScanSnapshot,
    getMistakeScanSnapshot
  );

  const [classFilter, setClassFilter] = useState<ClassFilter>('all');
  const [index, setIndex] = useState(0);
  const [phase, setPhase] = useState<Phase>('asking');
  const [replayFen, setReplayFen] = useState<string | null>(null);
  const replayTimersRef = useRef<number[]>([]);
  const [solved, setSolved] = useState<Set<string>>(new Set());
  const [engineLines, setEngineLines] = useState<Map<string, EngineTopLine[]>>(new Map());
  const [checkingMove, setCheckingMove] = useState(false);
  // undefined while the schedule is read; null when the user reviews games instead.
  const [deck, setDeck] = useState<Deck | null | undefined>(undefined);
  const [dueCount, setDueCount] = useState(0);
  const [themeFilter, setThemeFilter] = useState<ThemeId | 'all'>('all');
  const [themes, setThemes] = useState<Map<string, ThemeId>>(new Map());
  const [comesBack, setComesBack] = useState<number | null>(null);
  const helpedRef = useRef(false);

  const openDue = useCallback(async () => {
    const list = await dueMistakes().catch(() => []);
    setDueCount(list.length);
    setDeck(list.length > 0 ? { label: null, mistakes: list, done: new Set() } : null);
    setIndex(0);
    setPhase('asking');
  }, []);

  useEffect(() => {
    const handed = peekPractice();
    if (handed && handed.mistakes.length > 0) setDeck({ ...handed, done: new Set() });
    else void openDue();
  }, [openDue]);

  const leaveDeck = async () => {
    clearPractice();
    setDueCount((await dueMistakes().catch(() => [])).length);
    setDeck(null);
    setIndex(0);
    setPhase('asking');
  };

  useEffect(() => {
    try {
      const ids = JSON.parse(localStorage.getItem(SOLVED_KEY) || '[]') as unknown;
      if (Array.isArray(ids)) setSolved(new Set(ids.filter((x): x is string => typeof x === 'string')));
    } catch {}
  }, []);

  useEffect(() => {
    try {
      const stored = localStorage.getItem(FILTERS_KEY);
      if (stored) setFiltersState(normalizeFilters(JSON.parse(stored)));
      const n = Number(localStorage.getItem(SIZE_KEY));
      if (MISTAKE_SIZES.includes(n as MistakeSize)) setSizeState(n as MistakeSize);
    } catch {}
    setFiltersReady(true);
  }, []);

  const setFilters = (f: ScoutFilters) => {
    setFiltersState(f);
    try {
      localStorage.setItem(FILTERS_KEY, JSON.stringify(f));
    } catch {}
  };

  const setSize = (n: MistakeSize) => {
    setSizeState(n);
    try {
      localStorage.setItem(SIZE_KEY, String(n));
    } catch {}
  };

  const load = async (accounts: PlayerAccount[] = accountList.resolve(), pgn: PgnSource | null = accountList.pgn) => {
    if (loading) return;
    if (accounts.length === 0 && !pgn) return;
    const problem = filtersProblem(filters);
    if (problem) {
      setError(t(problem));
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const { sample: result, failures } = await fetchAndIndexSources(
        accounts,
        pgn ? [pgnSample(pgn.games, pgn.player)] : [],
        'all',
        { filters, maxGames: size }
      );
      const failed = failures.map((f) =>
        t('{name} on {platform} could not be loaded: {reason}', {
          name: f.account.username,
          platform: platformLabel(f.account.platform),
          reason: errorText(f.error, t, 'Could not fetch games.'),
        })
      );
      if (result.games.length === 0) {
        setSample(null);
        setError([t('No games found for {name} with these filters ({filters}).', { name: accountsLabel(pgn ? [...accounts, { platform: 'lichess', username: pgn.player }] : accounts), filters: describeFilters(filters, t, tag) }), ...failed].join(' '));
        return;
      }
      if (failed.length > 0) setError(failed.join(' '));
      // Accounts that loaded are the user's own: keep them in Settings → Connections too.
      const loaded = accounts.filter((a) => !failures.some((f) => accountKey(f.account) === accountKey(a)));
      if (loaded.length > 0) {
        savingToSettingsRef.current = true;
        try {
          addConnectedAccounts(loaded, limitsFor(user?.limited !== true).linkedAccounts);
        } finally {
          savingToSettingsRef.current = false;
        }
      }
      await restoreScannedEvals(result.games.map((g) => g.id));
      setSample(result);
      clearMistakeScanError();
      setIndex(0);
      setPhase('asking');
    } catch (err) {
      setError(errorText(err, t, 'Could not fetch games.'));
    } finally {
      setLoading(false);
    }
  };

  const autoLoadedSigRef = useRef<string | null>(null);
  const savingToSettingsRef = useRef(false);
  const loadRef = useRef(load);
  loadRef.current = load;
  const replaceRef = useRef(accountList.replace);
  replaceRef.current = accountList.replace;

  // Accounts load once the due positions are finished or left.
  const reviewingGames = deck === null;
  useEffect(() => {
    if (!filtersReady || !reviewingGames) return;
    const syncFromSettings = (forceReload: boolean) => {
      const linked = toPlayerAccounts(readConnectedAccounts());
      if (linked.length === 0) return;
      const sig = linked.map((a) => `${a.platform}:${a.username.toLowerCase()}`).join('|');
      if (!forceReload && autoLoadedSigRef.current === sig) return;
      autoLoadedSigRef.current = sig;
      replaceRef.current(linked);
      void loadRef.current(linked, null);
    };

    syncFromSettings(false);
    // A list this page just saved itself must not trigger a second load.
    const onSync = () => {
      if (!savingToSettingsRef.current) syncFromSettings(true);
    };
    const onStorage = (e: StorageEvent) => {
      if (e.key === null || e.key === CONNECTED_ACCOUNTS_KEY || e.key === LEGACY_ACCOUNTS_KEY) {
        syncFromSettings(true);
      }
    };
    window.addEventListener(CONNECTED_ACCOUNTS_EVENT, onSync);
    window.addEventListener('storage', onStorage);
    return () => {
      window.removeEventListener(CONNECTED_ACCOUNTS_EVENT, onSync);
      window.removeEventListener('storage', onStorage);
    };
  }, [filtersReady, reviewingGames]);

  const { mistakes, summary } = useMemo(
    () => collectMistakes(sample?.games ?? [], { evalOverrides }),
    [sample, evalOverrides]
  );

  const unanalysed = useMemo(
    () => (sample ? sample.games.filter((g) => !hasEvals(g) && !evalOverrides.has(g.id)) : []),
    [sample, evalOverrides]
  );

  const runScan = useCallback(() => {
    if (!sample) return;
    void startMistakeBackgroundScan(
      sample.games,
      SCAN_GAMES,
      SCAN_PLIES,
      t('The engine analysis failed. Try again in a moment.')
    );
  }, [sample, t]);

  useEffect(() => {
    if (!sample) return;
    const sampleKey = `${sample.games[0]?.id ?? 'empty'}:${sample.games.length}:${size}`;
    maybeAutoScanMistakes(
      sampleKey,
      sample.games,
      mistakes.length > 0,
      SCAN_GAMES,
      SCAN_PLIES,
      t('The engine analysis failed. Try again in a moment.')
    );
  }, [sample, size, mistakes.length, t]);

  const classCounts = useMemo(() => {
    const counts = new Map<ClassFilter, number>([['all', mistakes.length]]);
    for (const m of mistakes) counts.set(m.timeClass, (counts.get(m.timeClass) ?? 0) + 1);
    return counts;
  }, [mistakes]);

  const visible = useMemo(
    () =>
      deck
        ? deck.mistakes
        : mistakes.filter((m) => (classFilter === 'all' || m.timeClass === classFilter) && (themeFilter === 'all' || themes.get(m.id) === themeFilter)),
    [deck, mistakes, classFilter, themeFilter, themes]
  );
  const doneIds = deck ? deck.done : solved;
  const deckFinished = !!deck?.finished;

  // Naming a theme takes a few milliseconds per position, so a long list is read in small steps.
  useEffect(() => {
    let stale = false;
    void (async () => {
      const found = new Map<string, ThemeId>();
      for (const m of mistakes) {
        found.set(m.id, themeOf(m));
        if (found.size % 8 === 0) await new Promise((res) => setTimeout(res));
        if (stale) return;
      }
      setThemes(found);
    })();
    return () => {
      stale = true;
    };
  }, [mistakes]);

  const themeCounts = useMemo(() => {
    const counts = new Map<ThemeId, number>();
    for (const id of themes.values()) counts.set(id, (counts.get(id) ?? 0) + 1);
    return THEME_IDS.filter((id) => counts.has(id)).map((id) => ({ id, n: counts.get(id)! }));
  }, [themes]);
  const safeIdx = visible.length > 0 ? index % visible.length : 0;
  const active: PlayerMistake | null = deckFinished || deck === undefined ? null : visible[safeIdx] ?? null;
  const activeId = active?.id;
  useEffect(() => {
    helpedRef.current = false;
    setComesBack(null);
  }, [activeId]);
  const activeTheme = useMemo(() => (active ? THEMES[themeOf(active)] : null), [active]);

  // Engine top lines (MultiPV=3) so Best, Excellent, Great, and Brilliant moves are all accepted.
  const activeLines = active ? engineLines.get(active.id) ?? null : null;
  const activeTurn: 'white' | 'black' = active?.side === 'b' ? 'black' : 'white';
  const { acceptedUcis, bestUci, mayHaveMore } = useMemo(
    () =>
      active
        ? acceptedMistakeMovesFromLines(activeLines ?? [], activeTurn, active.bestUci)
        : { acceptedUcis: [], bestUci: null, mayHaveMore: false },
    [active, activeLines, activeTurn]
  );
  const bestPending = !!active && !active.bestUci && activeLines === null;

  useEffect(() => {
    if (!active || engineLines.has(active.id)) return;
    let cancelled = false;
    const id = active.id;
    import('@/lib/chess/stockfish')
      .then(({ evaluateFenWithStockfish }) => evaluateFenWithStockfish(active.fenBefore))
      .then((res) => {
        if (!cancelled) {
          const lines =
            res.topLines && res.topLines.length > 0
              ? res.topLines
              : res.bestMoveUci
              ? [{ pvIndex: 1, moveUci: res.bestMoveUci, moveSan: res.bestMoveSan ?? '', pvUci: [res.bestMoveUci], scoreCp: res.scoreCp, cp: res.scoreCp, mate: res.mate ?? null }]
              : [];
          setEngineLines((prev) => new Map(prev).set(id, lines));
        }
      })
      .catch(() => {
        if (!cancelled) setEngineLines((prev) => new Map(prev).set(id, []));
      });
    return () => {
      cancelled = true;
    };
  }, [active, engineLines]);

  const bestSan = active && bestUci ? sanOf(active.fenBefore, bestUci) : null;
  const acceptedSans = useMemo(() => {
    if (!active) return new Set<string>();
    const out = new Set<string>();
    for (const uci of acceptedUcis) {
      const s = sanOf(active.fenBefore, uci);
      if (s) out.add(s);
    }
    return out;
  }, [active, acceptedUcis]);

  const explanation = useMemo(() => {
    if (!active || !bestSan) return null;
    return analyzeMoveHeuristics({ fen: active.fenBefore, sanOrUci: bestSan, rankIndex: 0, isEngineBest: true });
  }, [active, bestSan]);

  const finish = (mistake: PlayerMistake, shown: boolean) => {
    setDeck((d) => (d ? { ...d, done: new Set(d.done).add(mistake.id) } : d));
    recordTry(mistake, shown ? 'shown' : helpedRef.current ? 'helped' : 'clean')
      .then(setComesBack)
      .catch(() => {});
  };
  const needHelp = (next: 'wrong' | 'hinted') => {
    helpedRef.current = true;
    setPhase(next);
  };

  const markSolved = useCallback((id: string) => {
    setSolved((prev) => {
      const next = new Set(prev).add(id);
      try {
        localStorage.setItem(SOLVED_KEY, JSON.stringify([...next].slice(-2000)));
      } catch {}
      return next;
    });
  }, []);

  const onBoardMove = (move: { from: string; to: string; san: string; promotion?: string }) => {
    if (!active || !bestUci || checkingMove || phase === 'solved' || phase === 'solution') return;
    const uci = `${move.from}${move.to}${move.promotion || ''}`;
    const isAccepted =
      acceptedSans.has(move.san) ||
      acceptedUcis.some((a) => a === uci || a.slice(0, 4) === uci.slice(0, 4));
    if (isAccepted) {
      setPhase('solved');
      markSolved(active.id);
      finish(active, false);
      return;
    }

    if (
      mayHaveMore &&
      activeLines?.[0] &&
      uci.slice(0, 4) !== active.playedUci.slice(0, 4) &&
      move.san !== active.playedSan
    ) {
      const top1 = activeLines[0];
      const fenBefore = active.fenBefore;
      const mistake = active;
      const turn = activeTurn;
      try {
        const c = new Chess(fenBefore);
        c.move({ from: move.from, to: move.to, promotion: move.promotion });
        const fenAfter = c.fen();
        setCheckingMove(true);
        import('@/lib/chess/stockfish')
          .then(({ evaluateFenWithStockfish }) => evaluateFenWithStockfish(fenAfter, 12))
          .then((res) => {
            setCheckingMove(false);
            if (isAfterEvalAcceptable(top1, res.scoreCp, res.mate, turn)) {
              setPhase('solved');
              markSolved(mistake.id);
              finish(mistake, false);
            } else {
              needHelp('wrong');
            }
          })
          .catch(() => {
            setCheckingMove(false);
            needHelp('wrong');
          });
        return;
      } catch {
        setCheckingMove(false);
      }
    }

    needHelp('wrong');
  };

  useEffect(() => {
    if (visible.length === 0 || phase !== 'asking') return;
    if (doneIds.has(visible[safeIdx]?.id ?? '')) {
      const firstUnsolved = visible.findIndex((m) => !doneIds.has(m.id));
      if (firstUnsolved !== -1 && firstUnsolved !== safeIdx) {
        setIndex(firstUnsolved);
      }
    }
    // Only jump when visible list or solved set loads while idle in 'asking'
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visible.length, classFilter, themeFilter, doneIds.size]);

  const clearReplayTimers = () => {
    for (const id of replayTimersRef.current) window.clearTimeout(id);
    replayTimersRef.current = [];
  };

  useEffect(() => () => clearReplayTimers(), []);

  const next = () => {
    if (visible.length === 0) return;
    clearReplayTimers();
    let nextIdx = (safeIdx + 1) % visible.length;
    for (let offset = 1; offset <= visible.length; offset++) {
      const cand = (safeIdx + offset) % visible.length;
      if (!doneIds.has(visible[cand].id)) {
        nextIdx = cand;
        break;
      }
    }
    const nextItem = visible[nextIdx];
    const INITIAL_PAUSE_MS = 1000;
    const doneTid = window.setTimeout(() => {
      setReplayFen(null);
      setDeck((d) => (d && d.done.size >= d.mistakes.length ? { ...d, finished: true } : d));
      setIndex(nextIdx);
      setPhase('asking');
    }, INITIAL_PAUSE_MS);
    replayTimersRef.current.push(doneTid);
  };

  const solvedCount = visible.filter((m) => doneIds.has(m.id)).length;
  const showAnswer = phase === 'solved' || phase === 'solution';
  const arrows =
    !active
      ? []
      : showAnswer && bestUci
      ? [{ from: bestUci.slice(0, 2), to: bestUci.slice(2, 4), color: 'green' }]
      : phase === 'asking' || phase === 'wrong'
      ? [{ from: active.playedUci.slice(0, 2), to: active.playedUci.slice(2, 4), color: 'red' }]
      : [];

  const errorBox = error && (
    <div role="alert" className="flex items-start gap-2 rounded-lg border border-loss/30 bg-loss/8 px-3 py-2 text-xs text-loss">
      <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
      <span>{error}</span>
    </div>
  );

  return (
    <div className="mx-auto w-full max-w-6xl space-y-4 text-fg">
      {deck === null && dueCount > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-line bg-surface px-4 py-3">
          <p className="text-sm font-semibold tabular-nums text-fg">{tp(dueCount, '{n} position due today', '{n} positions due today')}</p>
          <button type="button" onClick={() => void openDue()} className="btn-tactile px-3 text-xs">{t('Practice now')}</button>
        </div>
      )}

      {deck && (
        <>
          <PageHeader
            title={t('Mistake review')}
            note={deck.label ? t('Your positions with this theme: {theme}', { theme: t(deck.label) }) : t('Positions you missed before, back today so they stick.')}
          />
          {deckFinished ? (
            <div className="rounded-xl border border-line bg-surface px-4 py-10 text-center">
              <p className="text-base font-semibold text-fg">{tp(deck.done.size, 'Done, {n} position practised', 'Done, {n} positions practised')}</p>
              <p className="mx-auto mt-1 max-w-md text-sm text-fg-2">{t('Each one comes back later, sooner if you needed help.')}</p>
              <button type="button" onClick={() => void leaveDeck()} className="btn-primary mt-4 px-5 text-sm">{t('Find more mistakes in your games')}</button>
            </div>
          ) : (
            <button type="button" onClick={() => void leaveDeck()} className="btn-tactile px-3 text-xs">{t('Review your games instead')}</button>
          )}
        </>
      )}

      {deck === null && !sample && (
        <div className="mx-auto max-w-2xl space-y-4 pt-1 sm:pt-4">
          <PageHeader title={t('Mistake review')} note={t('Replay the positions where your accounts lost the most and find the move you missed.')} />
          <form
            onSubmit={(e) => {
              e.preventDefault();
              load();
            }}
            className="space-y-4 rounded-xl border border-line bg-surface p-3 sm:space-y-5 sm:p-6"
            aria-label={t('Account to review')}
          >
            <AccountListInput list={accountList} disabled={loading} allowPgn />
            <ScoutFiltersInline value={filters} onChange={setFilters} size={size} sizes={MISTAKE_SIZES} onSizeChange={setSize} disabled={loading} showRated={false} />
            <div className="flex flex-wrap items-center justify-between gap-3 sm:pt-1">
              <RatedOnlyCheckbox value={filters} onChange={setFilters} disabled={loading} />
              <button
                type="submit"
                disabled={loading || !accountList.ready || !!filtersProblem(filters)}
                className="flex items-center justify-center gap-1.5 whitespace-nowrap rounded-lg bg-ink px-6 py-2.5 text-sm font-semibold text-on-ink transition-colors hover:bg-ink-strong disabled:cursor-not-allowed disabled:opacity-60"
              >
                {loading ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> : <Search className="h-4 w-4" aria-hidden="true" />}
                {loading ? t('Loading games…') : t('Load games')}
              </button>
            </div>
          </form>
          {errorBox}
        </div>
      )}

      {deck === null && sample && (
        <>
          <PageHeader title={t('Mistake review')} note={t('Replay the positions where your accounts lost the most and find the move you missed.')} />
          <div className="grid grid-cols-2 gap-2 rounded-xl border border-line bg-surface p-2.5 lg:flex lg:items-center">
            <button
              type="button"
              disabled={loading}
              onClick={() => {
                setSample(null);
                setError(null);
              }}
              className="inline-flex items-center max-lg:col-span-2 justify-center gap-1.5 rounded-lg border border-line px-3 py-2 text-xs font-semibold text-fg transition-colors hover:bg-sunken disabled:opacity-60"
            >
              <SlidersHorizontal className="h-3.5 w-3.5" aria-hidden="true" />
              {t('Change accounts or filters')}
            </button>
            <p className="order-last min-w-0 flex-1 px-1 text-xs text-fg-2 max-lg:col-span-2 lg:order-none lg:truncate">{describeFilters(filters, t, tag)}</p>
            <AccountsPopover
              poolKey="mistakes"
              accounts={sampleAccounts(sample)}
              pgnPlayer={samplePgnPlayer(sample) && accountList.pgn ? samplePgnPlayer(sample) : null}
              disabled={loading}
              onApply={(accounts, keepPgn) => load(accounts, keepPgn ? accountList.pgn : null)}
            />
            <button
              type="button"
              disabled={loading}
              onClick={() => load(sampleAccounts(sample), samplePgnPlayer(sample) ? accountList.pgn : null)}
              className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-line px-3 py-2 text-xs font-semibold text-fg transition-colors hover:bg-sunken disabled:opacity-60"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} aria-hidden="true" />
              {t('Reload')}
            </button>
          </div>
          {errorBox}
        </>
      )}

      {deck === null && sample && (
        <section aria-label={t('Sample')} className="rounded-xl border border-line bg-surface p-3 sm:p-4">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="min-w-0 text-sm">
              <div className="flex flex-wrap items-center gap-1.5">
                <AccountChips accounts={sampleAccounts(sample)} />
                {samplePgnPlayer(sample) && (
                  <span className="inline-flex items-center gap-1.5 rounded-lg border border-line bg-sunken px-2 py-1 text-xs">
                    <FileText className="h-3.5 w-3.5 text-fg-2" aria-hidden="true" />
                    <span className="font-semibold text-fg" translate="no">{samplePgnPlayer(sample)}</span>
                    <span className="text-fg-3">PGN</span>
                  </span>
                )}
              </div>
              <p className="mt-1.5 text-xs tabular-nums text-fg-2">
                {tp(sample.games.length, '{n} game', '{n} games')} · {t('{n} analysed', { n: summary.gamesWithEvals })} · {tp(summary.total, '{n} mistake', '{n} mistakes')}
                {summary.bySeverity.blunder ? t(', {n} of them blunders', { n: summary.bySeverity.blunder }) : ''}
                {summary.worstPhase ? t('. Most come in the {phase}.', { phase: t(PHASE_LABELS[summary.worstPhase]) }) : ''}
              </p>
            </div>
            {/* While the first scan runs, the panel below shows its progress. */}
            {unanalysed.length > 0 && !(scan && mistakes.length === 0) && (
              <button
                type="button"
                onClick={runScan}
                disabled={!!scan}
                className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-lg border border-line px-3 py-1.5 text-xs font-semibold text-fg transition-colors hover:bg-sunken disabled:opacity-60"
              >
                {scan ? <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" /> : <Cpu className="h-3.5 w-3.5" aria-hidden="true" />}
                {scan
                  ? t('Analysing… {done}/{total} positions', { done: scan.done, total: scan.total })
                  : t('Analyse {n} more of {total} unanalysed games', { n: Math.min(SCAN_GAMES, unanalysed.length), total: unanalysed.length })}
              </button>
            )}
          </div>
          {unanalysed.length > 0 && !scan && (
            <p className="mt-2 text-xs text-fg-3">
              {sample.games.some((g) => g.platform === 'lichess')
                ? t('Only Lichess games that were analysed on Lichess carry evaluations; the rest are analysed here with Stockfish.')
                : t('Chess.com games come without evaluations, so they are analysed here with Stockfish.')}
            </p>
          )}
          {scanError && <p className="mt-2 text-xs text-loss">{scanError}</p>}

          {mistakes.length > 0 && (
            <div className="mt-3 flex flex-wrap gap-1" role="group" aria-label={t('Time control')}>
              {(['all', ...TIME_CLASSES.map((tc) => tc.id)] as ClassFilter[]).map((c) => {
                const n = classCounts.get(c) ?? 0;
                if (c !== 'all' && n === 0) return null;
                const label = t(c === 'all' ? 'All' : TIME_CLASSES.find((tc) => tc.id === c)?.label ?? c);
                return (
                  <button
                    key={c}
                    type="button"
                    aria-pressed={classFilter === c}
                    onClick={() => {
                      setClassFilter(c);
                      setIndex(0);
                      setPhase('asking');
                    }}
                    className={`rounded-md px-2.5 py-1 text-xs font-semibold tabular-nums transition-colors ${
                      classFilter === c ? 'bg-raised text-fg' : 'bg-sunken text-fg-2 hover:text-fg'
                    }`}
                  >
                    {label} {n}
                  </button>
                );
              })}
              {themeCounts.length > 1 && (
                <select
                  aria-label={t('Theme')}
                  value={themeFilter}
                  onChange={(e) => {
                    setThemeFilter(THEME_IDS.find((id) => id === e.target.value) ?? 'all');
                    setIndex(0);
                    setPhase('asking');
                  }}
                  className="rounded-md border border-line bg-sunken px-2 py-1 text-xs font-semibold text-fg sm:ml-auto"
                >
                  <option value="all">{t('All themes')}</option>
                  {themeCounts.map(({ id, n }) => (
                    <option key={id} value={id}>
                      {t(THEMES[id].label)} ({n})
                    </option>
                  ))}
                </select>
              )}
            </div>
          )}
        </section>
      )}

      {deck === null && sample && mistakes.length === 0 && scan && (
        <div className="rounded-xl border border-line bg-surface px-4 py-10 text-center" role="status">
          <p className="text-sm font-semibold text-fg">{t('Looking for your mistakes…')}</p>
          <div className="mx-auto mt-4 h-2 max-w-sm overflow-hidden rounded-full bg-sunken" aria-hidden="true">
            <div className="h-full rounded-full bg-ink" style={{ width: `${scan.total > 0 ? Math.round((scan.done / scan.total) * 100) : 0}%` }} />
          </div>
          <p className="mx-auto mt-3 max-w-md text-xs text-fg-2">{t('Stockfish is checking your recent games. The positions to replay appear here.')}</p>
        </div>
      )}

      {deck === null && sample && mistakes.length === 0 && !scan && (
        <div className="rounded-xl border border-dashed border-line px-4 py-10 text-center">
          <p className="text-sm font-semibold text-fg">
            {summary.gamesWithEvals === 0 ? t('None of these games is analysed yet') : t('No mistakes in {n} analysed games', { n: summary.gamesWithEvals })}
          </p>
          <p className="mx-auto mt-1 max-w-md text-xs text-fg-2">
            {summary.gamesWithEvals === 0
              ? t('Run the engine analysis above to find the mistakes in the most recent games.')
              : unanalysed.length > 0
              ? t('Analyse more games to widen the search.')
              : t('No analysed move lost enough to count as a mistake.')}
          </p>
        </div>
      )}

      {active && (
        <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-[minmax(0,520px)_1fr]">
          <div className="rounded-xl border border-line bg-surface p-3 sm:p-4">
            <div className="mb-2 flex items-center justify-between px-1 text-xs">
              <span className="font-semibold text-fg">
                {active.side === 'w' ? t('Move {n}, White to play', { n: active.moveNumber }) : t('Move {n}, Black to play', { n: active.moveNumber })}
              </span>
              <span className="text-fg-3">{t(TIME_CLASSES.find((tc) => tc.id === active.timeClass)?.label ?? active.timeClass)}</span>
            </div>
            <div>
              <ChessBoard
                fen={replayFen ?? active.fenBefore}
                orientation={active.side === 'w' ? 'white' : 'black'}
                interactive={!!bestUci && (phase === 'asking' || phase === 'wrong' || phase === 'hinted')}
                onMove={onBoardMove}
                arrows={arrows}
                correctSquares={showAnswer && bestUci ? [bestUci.slice(0, 2) as Square, bestUci.slice(2, 4) as Square] : null}
                incorrectSquares={phase === 'wrong' ? [active.playedUci.slice(0, 2) as Square, active.playedUci.slice(2, 4) as Square] : null}
                alternativeSquares={phase === 'hinted' && bestUci ? [bestUci.slice(0, 2) as Square, bestUci.slice(0, 2) as Square] : null}
              />
            </div>
          </div>

          <div className="space-y-4">
            <div className="space-y-4 rounded-xl border border-line bg-surface p-4 sm:p-5">
              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-fg tabular-nums">
                    {t('Position {n} of {total}', { n: safeIdx + 1, total: visible.length })}
                  </span>
                  <span className="tabular-nums text-fg-2">{t('{n} fixed', { n: solvedCount })}</span>
                </div>
                <div className="h-1.5 w-full overflow-hidden rounded-full bg-sunken">
                  <div className="h-full bg-win transition-[width] duration-300" style={{ width: `${visible.length ? (solvedCount / visible.length) * 100 : 0}%` }} />
                </div>
              </div>

              <div className="flex items-center justify-between gap-3 rounded-lg border border-line bg-canvas p-3">
                <div className="min-w-0">
                  <p className="truncate text-xs font-semibold text-fg">
                    {t('vs {name}', { name: active.opponent })}
                    <span className="font-normal text-fg-3">
                      {' '}
                      · {fmtDate(active.playedAt, tag)} · {active.result === 'win' ? t('won') : active.result === 'loss' ? t('lost') : t('drawn')}
                    </span>
                  </p>
                  <p className="truncate text-2xs text-fg-2">
                    {active.opening ? `${active.opening}. ` : ''}{t('Played')} <span className="font-mono font-semibold text-loss">{active.playedSan}</span>
                    {t(', winning chances {before}% → {after}%', { before: active.winBefore, after: active.winAfter })}
                  </p>
                </div>
                <div className="flex shrink-0 items-center gap-2">
                  {active.url && (
                    <a
                      href={active.url}
                      target="_blank"
                      rel="noreferrer"
                      className="rounded p-1 text-fg-3 hover:bg-sunken hover:text-fg"
                      aria-label={t('Open the game')}
                    >
                      <ExternalLink className="h-3.5 w-3.5" />
                    </a>
                  )}
                  <ClassificationIcon classification={active.severity} size={24} />
                </div>
              </div>

              {bestPending ? (
                <div className="flex items-center gap-2 rounded-lg border border-line bg-sunken p-3 text-xs text-fg-2">
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                  {t('Finding the best move with the engine…')}
                </div>
              ) : !bestUci ? (
                <div className="rounded-lg border border-line bg-sunken p-3 text-xs text-fg-2">
                  {t('The engine could not settle on a best move here. Skip to the next position.')}
                </div>
              ) : phase === 'asking' || phase === 'hinted' ? (
                <div className="space-y-1 rounded-lg border border-ink/30 bg-ink/10 p-3">
                  <p className="text-sm font-semibold text-fg">{t('Find a better move than {move}', { move: active.playedSan })}</p>
                  <p className="text-xs text-fg-2">
                    {phase === 'hinted'
                      ? t('Hint: the piece on {square} moves.', { square: bestUci.slice(0, 2) })
                      : t('The red arrow is the {severity} from the game. Play the move you should have played.', { severity: t(SEVERITY_LABELS[active.severity]) })}
                  </p>
                </div>
              ) : phase === 'wrong' ? (
                <div className="flex items-start gap-2.5 rounded-lg border border-loss/35 bg-loss/10 p-3">
                  <XCircle className="mt-0.5 h-5 w-5 shrink-0 text-loss" aria-hidden="true" />
                  <div>
                    <p className="text-sm font-semibold text-loss">{t('Not that one')}</p>
                    <p className="text-xs text-fg-2">{t('Try again, or take a hint.')}</p>
                  </div>
                </div>
              ) : (
                <div className="space-y-1.5 rounded-lg border border-win/35 bg-win/10 p-3">
                  <p className="flex items-center gap-2 text-sm font-semibold text-win">
                    <CheckCircle2 className="h-5 w-5 shrink-0" aria-hidden="true" />
                    {phase === 'solved' ? t('Correct:') : t('Best move:')} <span className="font-mono text-fg">{bestSan ?? bestUci}</span>
                  </p>
                  {explanation && (
                    <p className="text-xs leading-relaxed text-fg-2">
                      <strong className="text-fg">{t(explanation.insightTitle)}:</strong> {t(explanation.coachDescription, explanation.coachParams)}
                    </p>
                  )}
                  {activeTheme && (
                    <p className="text-xs leading-relaxed text-fg-2">
                      <strong className="text-fg">{t(activeTheme.label)}.</strong> {t(activeTheme.principle)}
                    </p>
                  )}
                  {comesBack && (
                    <p className="text-xs tabular-nums text-fg-3">{comesBack < new Date().setHours(24, 0, 0, 0) ? t('Comes back later today.') : t('Comes back on {date}.', { date: fmtDate(new Date(comesBack).toISOString(), tag) })}</p>
                  )}
                </div>
              )}

              <div className="grid grid-cols-3 gap-2">
                {!showAnswer ? (
                  <>
                    <button
                      type="button"
                      onClick={() => needHelp('hinted')}
                      disabled={phase === 'hinted' || !bestUci}
                      className="flex items-center justify-center gap-1.5 rounded-lg border border-line py-2.5 text-xs font-semibold text-fg hover:bg-sunken disabled:opacity-40"
                    >
                      <Lightbulb className="h-4 w-4" aria-hidden="true" />
                      {t('Hint')}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setPhase('solution');
                        if (active) finish(active, true);
                      }}
                      disabled={!bestUci}
                      className="flex items-center justify-center gap-1.5 rounded-lg border border-line py-2.5 text-xs font-semibold text-fg hover:bg-sunken disabled:opacity-40"
                    >
                      <Flag className="h-4 w-4" aria-hidden="true" />
                      {t('Show')}
                    </button>
                    <button
                      type="button"
                      onClick={next}
                      className="flex items-center justify-center gap-1.5 rounded-lg bg-sunken py-2.5 text-xs font-semibold text-fg hover:bg-raised"
                    >
                      {t('Skip')}
                      <ChevronRight className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </>
                ) : (
                  <>
                    <button
                      type="button"
                      onClick={() => setPhase('asking')}
                      className="flex items-center justify-center gap-1.5 rounded-lg border border-line py-2.5 text-xs font-semibold text-fg hover:bg-sunken"
                    >
                      <RotateCcw className="h-4 w-4" aria-hidden="true" />
                      {t('Retry')}
                    </button>
                    <button
                      type="button"
                      onClick={next}
                      className="col-span-2 flex items-center justify-center gap-1.5 rounded-lg bg-ink py-2.5 text-xs font-semibold text-on-ink transition-colors hover:bg-ink-strong"
                    >
                      {t('Next position')}
                      <ChevronRight className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </>
                )}
              </div>
            </div>

            <LiveEngineBar
              fen={active.fenBefore}
              orientation={active.side === 'w' ? 'white' : 'black'}
              defaultEnabled={false}
              defaultShowLines={true}
            />
          </div>
        </div>
      )}
    </div>
  );
}
