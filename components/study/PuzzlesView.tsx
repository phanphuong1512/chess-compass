'use client';

import { replyDelay } from '@/lib/board/prefs';
import { useI18n } from '@/components/i18n/I18nProvider';
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Chess } from 'chess.js';
import { ArrowRight, CheckCircle2, ExternalLink, Eye, Lightbulb, Loader2, RotateCcw, XCircle } from 'lucide-react';
import { checkPuzzleMove, themeLabel, type Puzzle } from '@/lib/chess/puzzles';
import { errorText, LocalizedError, tk } from '@/lib/i18n';
import ChessBoard from './ChessBoard';

type Status = 'solving' | 'wrong' | 'solved' | 'revealed';
type Angle = 'mix' | 'opening' | 'middlegame' | 'endgame';

const ANGLES: Array<{ id: Angle; label: string }> = [
  { id: 'mix', label: tk('Mixed') },
  { id: 'opening', label: tk('Opening') },
  { id: 'middlegame', label: tk('Middlegame') },
  { id: 'endgame', label: tk('Endgame') },
];

/** Room under the board: the page's bottom padding. */
const PAGE_BOTTOM = 20;

const STATS_KEY = 'cc_puzzle_stats';
interface Stats {
  solved: number;
  failed: number;
  streak: number;
}
const NO_STATS: Stats = { solved: 0, failed: 0, streak: 0 };

function loadStats(): Stats {
  try {
    const s = JSON.parse(localStorage.getItem(STATS_KEY) || 'null') as Partial<Stats> | null;
    return {
      solved: Math.max(0, Number(s?.solved) || 0),
      failed: Math.max(0, Number(s?.failed) || 0),
      streak: Math.max(0, Number(s?.streak) || 0),
    };
  } catch {
    return NO_STATS;
  }
}

const play = (fen: string, uci: string) => {
  const c = new Chess(fen);
  const m = c.move({ from: uci.slice(0, 2), to: uci.slice(2, 4), promotion: uci[4] });
  return { fen: c.fen(), san: m.san, from: m.from, to: m.to };
};

export interface PuzzleSource {
  /** API URL that serves the next puzzle, e.g. /api/puzzles/next?opening=Caro-Kann_Defense. */
  url: string;
  title: string;
  subtitle: string;
}

/**
 * Lichess puzzles, played out move by move: every solver move of the line must be found.
 * With `source`, every puzzle comes from that URL (no daily puzzle, no theme picker), and
 * `onSolved` hears each puzzle solved without a mistake.
 */
export default function PuzzlesView({ source, onSolved }: { source?: PuzzleSource; onSolved?: (id: string) => void } = {}) {
  const { t, tp, num } = useI18n();
  const [puzzle, setPuzzle] = useState<Puzzle | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [angle, setAngle] = useState<Angle>('mix');
  const [fen, setFen] = useState('');
  const [lastMove, setLastMove] = useState<{ from: string; to: string } | null>(null);
  const [at, setAt] = useState(0);
  const [status, setStatus] = useState<Status>('solving');
  const [failedThis, setFailedThis] = useState(false);
  const [hint, setHint] = useState(false);
  const [busy, setBusy] = useState(false);
  const [stats, setStats] = useState<Stats>(NO_STATS);
  const replyTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => setStats(loadStats()), []);
  useEffect(() => () => {
    if (replyTimer.current) clearTimeout(replyTimer.current);
  }, []);

  const record = (solved: boolean) => {
    setStats((s) => {
      const next = solved
        ? { solved: s.solved + 1, failed: s.failed, streak: s.streak + 1 }
        : { solved: s.solved, failed: s.failed + 1, streak: 0 };
      try {
        localStorage.setItem(STATS_KEY, JSON.stringify(next));
      } catch {}
      return next;
    });
  };

  const load = useCallback(async (url: string) => {
    if (replyTimer.current) clearTimeout(replyTimer.current);
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(url, { cache: 'no-store' });
      const body = await res.json();
      if (!res.ok || !body.success) throw new LocalizedError(typeof body?.error === 'string' ? body.error : 'Could not load a puzzle.');
      const p = body.data as Puzzle;
      setPuzzle(p);
      setFen(p.fen);
      setLastMove(p.lastMove);
      setAt(0);
      setStatus('solving');
      setFailedThis(false);
      setHint(false);
      setBusy(false);
    } catch (err) {
      setError(errorText(err, t, 'Could not load a puzzle.'));
    } finally {
      setLoading(false);
    }
  }, [t]);

  useEffect(() => {
    load(source?.url ?? '/api/puzzles/daily');
  }, [load, source?.url]);

  const next = () => load(source?.url ?? `/api/puzzles/next?angle=${angle}`);

  const onMove = (move: { from: string; to: string; promotion?: string }) => {
    if (!puzzle || busy || (status !== 'solving' && status !== 'wrong')) return;
    const uci = `${move.from}${move.to}${move.promotion ?? ''}`;
    const step = checkPuzzleMove(puzzle, fen, at, uci);
    if (step.kind === 'wrong') {
      // The board snaps the piece back; the user may try again, but the puzzle counts as failed.
      setStatus('wrong');
      if (!failedThis) {
        setFailedThis(true);
        record(false);
      }
      return;
    }
    const mine = play(fen, uci);
    setFen(mine.fen);
    setLastMove({ from: mine.from, to: mine.to });
    setHint(false);
    if (step.kind === 'solved') {
      setStatus('solved');
      if (!failedThis) {
        record(true);
        onSolved?.(puzzle.id);
      }
      return;
    }
    setStatus('solving');
    setBusy(true);
    replyTimer.current = setTimeout(() => {
      const reply = play(mine.fen, step.reply);
      setFen(reply.fen);
      setLastMove({ from: reply.from, to: reply.to });
      setAt(step.next);
      setBusy(false);
    }, replyDelay(450));
  };

  const reveal = () => {
    if (!puzzle) return;
    if (!failedThis) {
      setFailedThis(true);
      record(false);
    }
    setStatus('revealed');
  };

  const retry = () => {
    if (!puzzle) return;
    setFen(puzzle.fen);
    setLastMove(puzzle.lastMove);
    setAt(0);
    setStatus('solving');
    setHint(false);
  };

  /** The line in SAN from the starting position, for the reveal and the solved panel. */
  const solutionSan = useMemo(() => {
    if (!puzzle) return [];
    const out: string[] = [];
    let f = puzzle.fen;
    for (const uci of puzzle.solution) {
      const r = play(f, uci);
      out.push(r.san);
      f = r.fen;
    }
    return out;
  }, [puzzle]);

  const hintSquare = puzzle && hint && status !== 'solved' ? puzzle.solution[at]?.slice(0, 2) : null;
  const solverMoves = puzzle ? Math.ceil(puzzle.solution.length / 2) : 0;
  const found = Math.floor(at / 2);

  const turnNumber = puzzle ? Number(puzzle.fen.split(' ')[5]) || 1 : 1;
  const blackFirst = puzzle ? puzzle.fen.split(' ')[1] === 'b' : false;
  /** The line so far as a scoresheet: shown move by move while solving, whole once done. */
  const sheet = useMemo(() => {
    const shown = status === 'solved' || status === 'revealed' ? solutionSan : solutionSan.slice(0, at);
    return shown.map((san, i) => {
      const ply = i + (blackFirst ? 1 : 0);
      const n = turnNumber + Math.floor(ply / 2);
      const label = ply % 2 === 0 ? `${n}.` : i === 0 ? `${n}…` : '';
      return { san, label, mine: i % 2 === 0 };
    });
  }, [solutionSan, status, at, blackFirst, turnNumber]);

  const sideName = puzzle?.orientation === 'black' ? t('Black') : t('White');
  const prompt =
    status === 'wrong'
      ? { tone: 'loss', Icon: XCircle, title: t('Not the move'), body: t('Try again, or show the solution.') }
      : status === 'solved'
        ? failedThis
          ? { tone: 'draw', Icon: CheckCircle2, title: t('Line completed'), body: t('It counts as not solved, because you made a mistake or used the solution.') }
          : { tone: 'win', Icon: CheckCircle2, title: t('Solved'), body: t('Every move found.') }
        : status === 'revealed'
          ? { tone: 'draw', Icon: Eye, title: t('Solution shown'), body: t('It counts as not solved. Play it through again to remember it.') }
          : at > 0
            ? { tone: 'win', Icon: CheckCircle2, title: t('Best move'), body: t('Keep going: find the next move for {side}.', { side: sideName }) }
            : { tone: 'ink', Icon: null, title: t('Your turn'), body: t('Find the best move for {side}.', { side: sideName }) };
  const toneClass: Record<string, string> = {
    loss: 'bg-loss/10 text-loss',
    win: 'bg-win/10 text-win',
    draw: 'bg-sunken text-fg',
    ink: 'bg-sunken text-fg',
  };

  const btn = 'inline-flex items-center justify-center gap-1.5 rounded-lg border border-line px-3 py-2 text-xs font-semibold text-fg transition-colors hover:bg-sunken disabled:opacity-50';

  return (
    <div className="w-full bg-canvas">
      <div className="mx-auto w-fit max-w-full">
        <header className="mb-4 flex flex-wrap items-baseline gap-x-3 gap-y-1">
          <h1 className="font-narrow text-xl font-bold text-fg">{source ? source.title : t('Puzzles')}</h1>
          <p className="text-xs text-fg-3">{source ? source.subtitle : t('Real puzzles from the Lichess puzzle database. Find every move of the line.')}</p>
        </header>

        {error && (
          <div role="alert" className="mb-4 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-loss/30 bg-loss/8 px-3 py-2 text-sm text-loss">
            <span>{error}</span>
            <button type="button" onClick={next} className="rounded-md border border-loss/40 px-2 py-1 text-xs font-semibold">
              {t('Try again')}
            </button>
          </div>
        )}

        {loading && !puzzle ? (
          <div className="flex w-[min(100%,56rem)] justify-center p-10">
            <Loader2 className="h-5 w-5 animate-spin text-fg-3" aria-label={t('Loading puzzle')} />
          </div>
        ) : (
          puzzle && (
            <div className="grid gap-5 lg:grid-cols-[minmax(0,min(44rem,calc(100dvh-8.5rem)))_20rem]">
              <div className="min-w-0">
                <ChessBoard
                  fitViewport={PAGE_BOTTOM}
                  maxSize={704}
                  fen={fen}
                  orientation={puzzle.orientation}
                  lastMove={lastMove}
                  onMove={onMove}
                  interactive={!busy && !loading && (status === 'solving' || status === 'wrong')}
                  alternativeSquares={hintSquare ? [hintSquare, hintSquare] : null}
                />
              </div>

              <aside className="flex min-h-0 flex-col overflow-hidden rounded-xl border border-line bg-surface">
                <div className="flex items-start justify-between gap-3 border-b border-line px-4 py-3">
                  <div>
                    <p className="text-2xs text-fg-3">{t('Rating')}</p>
                    <p className="font-narrow text-3xl font-bold leading-none tabular-nums text-fg">{puzzle.rating}</p>
                    <p className="mt-1 text-2xs tabular-nums text-fg-3">{tp(puzzle.plays, '{n} play', '{n} plays')}</p>
                  </div>
                  <div className="flex max-w-[11rem] flex-wrap justify-end gap-1">
                    {puzzle.themes.slice(0, 4).map((theme) => (
                      <span key={theme} className="rounded bg-sunken px-1.5 py-0.5 text-2xs font-medium text-fg-2">
                        {themeLabel(theme, t)}
                      </span>
                    ))}
                  </div>
                </div>

                <div className="flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto p-4">
                  <div className={`rounded-lg px-3 py-2.5 ${toneClass[prompt.tone]}`} role="status" aria-live="polite">
                    <p className="flex items-center gap-2 text-sm font-semibold">
                      {prompt.Icon ? (
                        <prompt.Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                      ) : (
                        <span
                          aria-hidden="true"
                          className={`h-3.5 w-3.5 shrink-0 rounded-full ring-1 ring-line-strong ${puzzle.orientation === 'white' ? 'bg-side-w' : 'bg-side-b'}`}
                        />
                      )}
                      {prompt.title}
                    </p>
                    <p className="mt-0.5 text-xs text-fg-2">{prompt.body}</p>
                  </div>

                  <div>
                    <div className="mb-1.5 flex items-baseline justify-between text-2xs text-fg-3">
                      <span>{t('Moves to find')}</span>
                      <span className="tabular-nums">
                        {Math.min(found, solverMoves)} / {solverMoves}
                      </span>
                    </div>
                    <ol className="flex gap-1" aria-hidden="true">
                      {Array.from({ length: solverMoves }, (_, i) => (
                        <li
                          key={i}
                          className={`h-1.5 flex-1 rounded-full ${
                            i < found ? 'bg-win' : i === found && status === 'wrong' ? 'bg-loss' : i === found && status === 'revealed' ? 'bg-draw' : 'bg-line-strong'
                          }`}
                        />
                      ))}
                    </ol>
                  </div>

                  <ol className="flex min-h-[2rem] flex-wrap items-baseline gap-x-1 gap-y-1 text-sm tabular-nums" aria-label={t('Solution line')}>
                    {sheet.length === 0 ? (
                      <li className="text-xs text-fg-3">{t('Your moves appear here.')}</li>
                    ) : (
                      sheet.map((m, i) => (
                        <li key={i} className="flex items-baseline">
                          {m.label && <span className="mr-0.5 text-2xs text-fg-3">{m.label}</span>}
                          <span className={`rounded px-1 ${m.mine ? 'font-semibold text-fg' : 'text-fg-2'}`}>{m.san}</span>
                        </li>
                      ))
                    )}
                  </ol>

                  <div className="mt-auto space-y-2">
                    {(status === 'solving' || status === 'wrong') && (
                      <div className="grid grid-cols-2 gap-2">
                        <button type="button" onClick={() => setHint(true)} disabled={hint} className={btn}>
                          <Lightbulb className="h-4 w-4" aria-hidden="true" />
                          {t('Hint')}
                        </button>
                        <button type="button" onClick={reveal} className={btn}>
                          <Eye className="h-4 w-4" aria-hidden="true" />
                          {t('Solution')}
                        </button>
                      </div>
                    )}
                    {(status === 'revealed' || status === 'solved') && (
                      <button type="button" onClick={retry} className={`${btn} w-full`}>
                        <RotateCcw className="h-4 w-4" aria-hidden="true" />
                        {t('Try it again')}
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={next}
                      disabled={loading}
                      className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg bg-ink px-3 py-2.5 text-sm font-semibold text-on-ink transition-colors hover:bg-ink-strong disabled:opacity-60"
                    >
                      {loading ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> : <ArrowRight className="h-4 w-4" aria-hidden="true" />}
                      {t('Next puzzle')}
                    </button>
                  </div>
                </div>

                <div className="space-y-3 border-t border-line px-4 py-3">
                  <dl className="grid grid-cols-3 text-center">
                    {[
                      [t('Solved'), stats.solved, 'text-win'],
                      [t('Failed'), stats.failed, 'text-loss'],
                      [t('Streak'), stats.streak, 'text-fg'],
                    ].map(([k, v, c]) => (
                      <div key={k as string}>
                        <dd className={`font-narrow text-lg font-bold tabular-nums ${c}`}>{num(v as number)}</dd>
                        <dt className="text-2xs text-fg-3">{k}</dt>
                      </div>
                    ))}
                  </dl>
                  {!source && <div>
                    <p className="mb-1.5 text-2xs text-fg-3">{t('Next puzzles')}</p>
                    <div className="grid grid-cols-4 rounded-lg bg-sunken p-0.5" role="group" aria-label={t('Puzzle theme')}>
                      {ANGLES.map((a) => (
                        <button
                          key={a.id}
                          type="button"
                          aria-pressed={angle === a.id}
                          onClick={() => setAngle(a.id)}
                          className={`rounded-md py-1.5 text-2xs font-semibold transition-colors ${
                            angle === a.id ? 'bg-surface text-fg ring-1 ring-line' : 'text-fg-2 hover:text-fg'
                          }`}
                        >
                          {t(a.label)}
                        </button>
                      ))}
                    </div>
                  </div>}
                  <a href={puzzle.gameUrl} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-2xs text-fg-2 hover:text-fg">
                    {t('Source game on Lichess')}
                    <ExternalLink className="h-3 w-3" aria-hidden="true" />
                  </a>
                </div>
              </aside>
            </div>
          )
        )}
      </div>
    </div>
  );
}
