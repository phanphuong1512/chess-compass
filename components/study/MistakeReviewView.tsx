'use client';

import { tk } from '@/lib/i18n';
import { useI18n } from '@/components/i18n/I18nProvider';
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Chess, type Square } from 'chess.js';
import {
  AlertTriangle,
  CheckCircle2,
  ChevronRight,
  Cpu,
  ExternalLink,
  Flag,
  Lightbulb,
  Loader2,
  RotateCcw,
  Search,
  XCircle,
} from 'lucide-react';
import ChessBoard from '@/components/study/ChessBoard';
import LiveEngineBar from '@/components/study/LiveEngineBar';
import { ClassificationIcon } from '@/components/icons/MoveClassificationIcons';
import { loadMyName } from '@/components/study/useOpponentDossier';
import { analyzeMoveHeuristics } from '@/lib/chess/chessflareHeuristics';
import { evalsFromPositions, planEngineScan } from '@/lib/chess/dossier/engineScan';
import { collectMistakes, hasEvals, type PlayerMistake } from '@/lib/chess/mistakes';
import {
  fetchAndIndexOpponent,
  type IndexedOpponentSample,
  type OpponentPlatform,
  type PlyEval,
} from '@/lib/chess/opponentScout';
import { DEFAULT_SCOUT_FILTERS, TIME_CLASSES, type PeriodFilter, type TimeClass } from '@/lib/chess/scoutFilters';

const ACCOUNT_KEY = 'cc_mistake_account';
const SOLVED_KEY = 'cc_mistakes_solved';
const SCAN_GAMES = 10;
const SCAN_PLIES = 80;
const MAX_GAMES = 100;

const PERIOD_OPTIONS: Array<{ id: Exclude<PeriodFilter, 'custom' | 'all'>; label: string }> = [
  { id: '1m', label: tk('the last month') },
  { id: '3m', label: tk('the last 3 months') },
  { id: '6m', label: tk('the last 6 months') },
];

type Phase = 'asking' | 'wrong' | 'hinted' | 'solved' | 'solution';
type ClassFilter = 'all' | TimeClass;

const platformLabel = (p: OpponentPlatform) => (p === 'chesscom' ? 'Chess.com' : 'Lichess');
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

interface Account {
  platform: OpponentPlatform;
  username: string;
}

function loadAccount(): Account {
  try {
    const raw = JSON.parse(localStorage.getItem(ACCOUNT_KEY) || 'null') as Partial<Account> | null;
    if (raw && (raw.platform === 'chesscom' || raw.platform === 'lichess') && typeof raw.username === 'string') {
      return { platform: raw.platform, username: raw.username };
    }
  } catch {}
  const chesscom = loadMyName('chesscom');
  if (chesscom) return { platform: 'chesscom', username: chesscom };
  const lichess = loadMyName('lichess');
  return { platform: lichess ? 'lichess' : 'chesscom', username: lichess };
}

export default function MistakeReviewView() {
  const { t, tp, tag } = useI18n();
  const [platform, setPlatform] = useState<OpponentPlatform>('chesscom');
  const [username, setUsername] = useState('');
  const [period, setPeriod] = useState<Exclude<PeriodFilter, 'custom' | 'all'>>('3m');
  const [sample, setSample] = useState<IndexedOpponentSample | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [evalOverrides, setEvalOverrides] = useState<Map<string, Array<PlyEval | null>>>(new Map());
  const [scan, setScan] = useState<{ done: number; total: number } | null>(null);
  const [scanError, setScanError] = useState<string | null>(null);

  const [classFilter, setClassFilter] = useState<ClassFilter>('all');
  const [index, setIndex] = useState(0);
  const [phase, setPhase] = useState<Phase>('asking');
  const [solved, setSolved] = useState<Set<string>>(new Set());
  const [bestMoves, setBestMoves] = useState<Map<string, string | null>>(new Map());

  useEffect(() => {
    const a = loadAccount();
    setPlatform(a.platform);
    setUsername(a.username);
    try {
      const ids = JSON.parse(localStorage.getItem(SOLVED_KEY) || '[]') as unknown;
      if (Array.isArray(ids)) setSolved(new Set(ids.filter((x): x is string => typeof x === 'string')));
    } catch {}
  }, []);

  const load = async () => {
    const clean = username.trim();
    if (!clean || loading) return;
    setLoading(true);
    setError(null);
    try {
      const result = await fetchAndIndexOpponent(platform, clean, 'all', {
        filters: { ...DEFAULT_SCOUT_FILTERS, period },
        maxGames: MAX_GAMES,
      });
      localStorage.setItem(ACCOUNT_KEY, JSON.stringify({ platform, username: clean }));
      if (result.games.length === 0) {
        setSample(null);
        setError(t('No games found for {name} on {platform} in {period}.', { name: clean, platform: platformLabel(platform), period: t(PERIOD_OPTIONS.find((p) => p.id === period)?.label ?? '') }));
        return;
      }
      setSample(result);
      setEvalOverrides(new Map());
      setScanError(null);
      setIndex(0);
      setPhase('asking');
    } catch (err) {
      setError(err instanceof Error ? err.message : t('Could not fetch games.'));
    } finally {
      setLoading(false);
    }
  };

  const { mistakes, summary } = useMemo(
    () => collectMistakes(sample?.games ?? [], { evalOverrides }),
    [sample, evalOverrides]
  );

  const unanalysed = useMemo(
    () => (sample ? sample.games.filter((g) => !hasEvals(g) && !evalOverrides.has(g.id)) : []),
    [sample, evalOverrides]
  );

  const runScan = async () => {
    if (!sample || scan || unanalysed.length === 0) return;
    setScanError(null);
    const plan = planEngineScan(unanalysed, SCAN_GAMES, SCAN_PLIES);
    if (plan.fens.length === 0) return;
    setScan({ done: 0, total: plan.fens.length });
    try {
      const { evaluateBatchWithStockfish } = await import('@/lib/chess/stockfish');
      const results = await evaluateBatchWithStockfish(plan.fens, (done, total) => setScan({ done, total }));
      setEvalOverrides((prev) => {
        const next = new Map(prev);
        for (const id of plan.gameIds) {
          const game = sample.games.find((g) => g.id === id);
          if (!game) continue;
          const evals = evalsFromPositions(game, (fen) => results.get(fen), SCAN_PLIES).map((e, i) => {
            if (!e) return e;
            // The best move instead of ply i is the engine's choice in the position before it.
            const prevFen = i === 0 ? null : game.moves[i - 1].afterFen;
            const best = prevFen ? results.get(prevFen)?.bestMoveUci ?? null : null;
            return best ? { ...e, best } : e;
          });
          next.set(id, evals);
        }
        return next;
      });
    } catch {
      setScanError(t('The engine analysis failed. Try again in a moment.'));
    } finally {
      setScan(null);
    }
  };

  const classCounts = useMemo(() => {
    const counts = new Map<ClassFilter, number>([['all', mistakes.length]]);
    for (const m of mistakes) counts.set(m.timeClass, (counts.get(m.timeClass) ?? 0) + 1);
    return counts;
  }, [mistakes]);

  const visible = useMemo(
    () => (classFilter === 'all' ? mistakes : mistakes.filter((m) => m.timeClass === classFilter)),
    [mistakes, classFilter]
  );
  const safeIdx = visible.length > 0 ? index % visible.length : 0;
  const active: PlayerMistake | null = visible[safeIdx] ?? null;

  // Best move: from the source when known, otherwise from the engine for this position only.
  const bestUci = active ? active.bestUci ?? bestMoves.get(active.id) ?? null : null;
  const bestPending = !!active && !active.bestUci && !bestMoves.has(active.id);
  useEffect(() => {
    if (!active || active.bestUci || bestMoves.has(active.id)) return;
    let cancelled = false;
    const id = active.id;
    import('@/lib/chess/stockfish')
      .then(({ evaluateFenWithStockfish }) => evaluateFenWithStockfish(active.fenBefore))
      .then((res) => {
        if (!cancelled) setBestMoves((prev) => new Map(prev).set(id, res.bestMoveUci ?? null));
      })
      .catch(() => {
        if (!cancelled) setBestMoves((prev) => new Map(prev).set(id, null));
      });
    return () => {
      cancelled = true;
    };
  }, [active, bestMoves]);

  const bestSan = active && bestUci ? sanOf(active.fenBefore, bestUci) : null;

  const explanation = useMemo(() => {
    if (!active || !bestSan) return null;
    return analyzeMoveHeuristics({ fen: active.fenBefore, sanOrUci: bestSan, rankIndex: 0, isEngineBest: true });
  }, [active, bestSan]);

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
    if (!active || !bestUci || phase === 'solved' || phase === 'solution') return;
    const uci = `${move.from}${move.to}${move.promotion || ''}`;
    if (move.san === bestSan || uci.slice(0, 4) === bestUci.slice(0, 4)) {
      setPhase('solved');
      markSolved(active.id);
    } else {
      setPhase('wrong');
    }
  };

  const next = () => {
    if (visible.length === 0) return;
    setIndex((i) => (i + 1) % visible.length);
    setPhase('asking');
  };

  const solvedCount = visible.filter((m) => solved.has(m.id)).length;
  const showAnswer = phase === 'solved' || phase === 'solution';
  const arrows =
    !active
      ? []
      : showAnswer && bestUci
      ? [{ from: bestUci.slice(0, 2), to: bestUci.slice(2, 4), color: 'green' }]
      : phase === 'asking' || phase === 'wrong'
      ? [{ from: active.playedUci.slice(0, 2), to: active.playedUci.slice(2, 4), color: 'red' }]
      : [];
  const account = sample?.opponent.username ?? username.trim();

  return (
    <div className="mx-auto w-full max-w-6xl space-y-4 px-3 py-4 text-fg sm:px-6 sm:py-6">
      <header className="space-y-1">
        <h2 className="font-narrow text-2xl font-bold text-fg">{t('Mistake review')}</h2>
        <p className="max-w-2xl text-sm text-fg-2">
          {t('Replay the positions where an account lost the most and find the move it missed. Only moves played by that account are reviewed, never its opponents’.')}
        </p>
      </header>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          load();
        }}
        className="flex flex-col gap-2 rounded-xl border border-line bg-surface p-3 sm:flex-row sm:items-end sm:p-4"
        aria-label={t('Account to review')}
      >
        <div className="space-y-1">
          <span className="block text-xs font-medium text-fg-2">{t('Platform')}</span>
          <div className="grid grid-cols-2 rounded-lg bg-sunken p-0.5" role="group" aria-label={t('Platform')}>
            {(['chesscom', 'lichess'] as const).map((p) => (
              <button
                key={p}
                type="button"
                onClick={() => setPlatform(p)}
                aria-pressed={platform === p}
                className={`rounded-md px-3 py-1.5 text-xs font-semibold transition-colors ${
                  platform === p ? 'bg-surface text-fg ring-1 ring-line' : 'text-fg-2 hover:text-fg'
                }`}
              >
                {platformLabel(p)}
              </button>
            ))}
          </div>
        </div>
        <label className="flex-1 space-y-1">
          <span className="block text-xs font-medium text-fg-2">{t('Account')}</span>
          <span className="relative block">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-fg-3" aria-hidden="true" />
            <input
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder={t('{platform} username…', { platform: platformLabel(platform) })}
              name="account"
              autoComplete="off"
              spellCheck={false}
              className="w-full rounded-lg border border-line-strong bg-surface py-2 pl-9 pr-3 text-sm text-fg placeholder:text-fg-3 focus:border-ink"
            />
          </span>
        </label>
        <label className="space-y-1">
          <span className="block text-xs font-medium text-fg-2">{t('Games from')}</span>
          <select
            value={period}
            onChange={(e) => setPeriod(e.target.value as typeof period)}
            className="w-full rounded-lg border border-line-strong bg-surface px-2.5 py-2 text-sm text-fg focus:border-ink sm:w-36"
          >
            {PERIOD_OPTIONS.map((p) => (
              <option key={p.id} value={p.id}>
                {t(p.label)}
              </option>
            ))}
          </select>
        </label>
        <button
          type="submit"
          disabled={loading || !username.trim()}
          className="flex items-center justify-center gap-1.5 rounded-lg bg-ink px-4 py-2 text-sm font-semibold text-on-ink transition-colors hover:bg-ink-strong disabled:cursor-not-allowed disabled:opacity-60"
        >
          {loading ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> : <Search className="h-4 w-4" aria-hidden="true" />}
          {loading ? t('Loading games…') : sample ? t('Reload') : t('Load games')}
        </button>
      </form>

      {error && (
        <div role="alert" className="flex items-start gap-2 rounded-lg border border-loss/30 bg-loss/8 px-3 py-2 text-xs text-loss">
          <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span>{error}</span>
        </div>
      )}

      {!sample && !loading && !error && (
        <div className="rounded-xl border border-dashed border-line px-4 py-10 text-center">
          <p className="text-sm font-semibold text-fg">{t('Enter the account to review')}</p>
          <p className="mx-auto mt-1 max-w-md text-xs text-fg-2">
            {t('Games are downloaded from {platform} for that account. Nothing is shown until you load one, so every position you see comes from its own games.', { platform: platformLabel(platform) })}
          </p>
        </div>
      )}

      {sample && (
        <section aria-label={t('Sample')} className="rounded-xl border border-line bg-surface p-3 sm:p-4">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="min-w-0 text-sm">
              <p className="text-fg">
                <span className="font-semibold" translate="no">{account}</span>
                <span className="text-fg-3"> {t('on {platform}', { platform: platformLabel(sample.opponent.platform) })}</span>
              </p>
              <p className="mt-0.5 text-xs tabular-nums text-fg-2">
                {tp(sample.games.length, '{n} game', '{n} games')} · {t('{n} analysed', { n: summary.gamesWithEvals })} · {tp(summary.total, '{n} mistake', '{n} mistakes')}
                {summary.bySeverity.blunder ? t(', {n} of them blunders', { n: summary.bySeverity.blunder }) : ''}
                {summary.worstPhase ? t('. Most come in the {phase}.', { phase: t(PHASE_LABELS[summary.worstPhase]) }) : ''}
              </p>
            </div>
            {unanalysed.length > 0 && (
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
              {sample.opponent.platform === 'chesscom'
                ? t('Chess.com games come without evaluations, so they are analysed here with Stockfish.')
                : t('Only Lichess games that were analysed on Lichess carry evaluations; the rest are analysed here with Stockfish.')}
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
                      classFilter === c ? 'bg-ink text-on-ink' : 'bg-sunken text-fg-2 hover:text-fg'
                    }`}
                  >
                    {label} {n}
                  </button>
                );
              })}
            </div>
          )}
        </section>
      )}

      {sample && mistakes.length === 0 && (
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
            <div className="aspect-square overflow-hidden rounded-lg">
              <ChessBoard
                fen={active.fenBefore}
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
                </div>
              )}

              <div className="grid grid-cols-3 gap-2">
                {!showAnswer ? (
                  <>
                    <button
                      type="button"
                      onClick={() => setPhase('hinted')}
                      disabled={phase === 'hinted' || !bestUci}
                      className="flex items-center justify-center gap-1.5 rounded-lg border border-line py-2.5 text-xs font-semibold text-fg hover:bg-sunken disabled:opacity-40"
                    >
                      <Lightbulb className="h-4 w-4" aria-hidden="true" />
                      {t('Hint')}
                    </button>
                    <button
                      type="button"
                      onClick={() => setPhase('solution')}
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
