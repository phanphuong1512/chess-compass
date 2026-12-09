'use client';

import { useI18n } from '@/components/i18n/I18nProvider';
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Chess } from 'chess.js';
import { ArrowRight, CheckCircle2, ExternalLink, Eye, Lightbulb, Loader2, RotateCcw, XCircle } from 'lucide-react';
import { TurnIndicatorBadge } from '@/components/icons/ChessPieceIcons';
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

/** Lichess puzzles, played out move by move: every solver move of the line must be found. */
export default function PuzzlesView() {
  const { t, num } = useI18n();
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
    load('/api/puzzles/daily');
  }, [load]);

  const next = () => load(`/api/puzzles/next?angle=${angle}`);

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
      if (!failedThis) record(true);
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
    }, 450);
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

  return (
    <div className="w-full min-h-[calc(100dvh-3.5rem)] bg-canvas p-4 sm:p-6 lg:p-8">
      <div className="mx-auto max-w-5xl space-y-5">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h1 className="font-narrow text-2xl font-bold text-fg">{t('Puzzles')}</h1>
            <p className="mt-1 text-xs text-fg-2">{t('Real puzzles from the Lichess puzzle database. Find every move of the line.')}</p>
          </div>
          <dl className="grid grid-cols-3 gap-4 text-right">
            {[
              [t('Solved'), stats.solved],
              [t('Failed'), stats.failed],
              [t('Streak'), stats.streak],
            ].map(([k, v]) => (
              <div key={k as string}>
                <dt className="text-2xs text-fg-3">{k}</dt>
                <dd className="text-sm font-bold tabular-nums text-fg">{v}</dd>
              </div>
            ))}
          </dl>
        </div>

        {error && (
          <div role="alert" className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-loss/30 bg-loss/8 px-3 py-2 text-sm text-loss">
            <span>{error}</span>
            <button type="button" onClick={next} className="rounded-md border border-loss/40 px-2 py-1 text-xs font-semibold">
              {t('Try again')}
            </button>
          </div>
        )}

        {loading && !puzzle ? (
          <div className="flex justify-center p-10">
            <Loader2 className="h-5 w-5 animate-spin text-fg-3" aria-label={t('Loading puzzle')} />
          </div>
        ) : (
          puzzle && (
            <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-12">
              <div className="rounded-xl border border-line bg-surface p-3 sm:p-4 lg:col-span-7">
                <div className="mb-3 flex items-center justify-between px-1">
                  <TurnIndicatorBadge turn={puzzle.orientation} label={puzzle.orientation === 'white' ? t('White to move') : t('Black to move')} />
                  <span className="text-2xs tabular-nums text-fg-2">
                    {t('Rating {rating} · {plays} plays', { rating: puzzle.rating, plays: num(puzzle.plays) })}
                  </span>
                </div>
                <div className="mx-auto max-w-[480px]">
                  <ChessBoard
                    fen={fen}
                    orientation={puzzle.orientation}
                    lastMove={lastMove}
                    onMove={onMove}
                    interactive={!busy && !loading && (status === 'solving' || status === 'wrong')}
                    alternativeSquares={hintSquare ? [hintSquare, hintSquare] : null}
                  />
                </div>
              </div>

              <div className="space-y-4 lg:col-span-5">
                <div className="space-y-4 rounded-xl border border-line bg-surface p-4">
                  <div className="flex flex-wrap gap-1.5">
                    {puzzle.themes.map((theme) => (
                      <span key={theme} className="rounded-md bg-sunken px-2 py-0.5 text-2xs font-medium text-fg-2">
                        {themeLabel(theme, t)}
                      </span>
                    ))}
                  </div>

                  <p className="text-sm text-fg-2">
                    {t('Move {n} of {total}', { n: Math.min(found + 1, solverMoves), total: solverMoves })}
                  </p>

                  {status === 'wrong' && (
                    <p className="flex items-center gap-2 text-sm font-semibold text-loss" role="status">
                      <XCircle className="h-4 w-4" aria-hidden="true" />
                      {t('Not the move. Try again or reveal the line.')}
                    </p>
                  )}
                  {status === 'solved' && (
                    <p className="flex items-center gap-2 text-sm font-semibold text-win" role="status">
                      <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                      {failedThis ? t('Line completed (counted as failed).') : t('Solved.')}
                    </p>
                  )}
                  {(status === 'solved' || status === 'revealed') && (
                    <p className="font-mono text-xs text-fg">{solutionSan.join(' ')}</p>
                  )}

                  <div className="flex flex-wrap gap-2">
                    {(status === 'solving' || status === 'wrong') && (
                      <>
                        <button
                          type="button"
                          onClick={() => setHint(true)}
                          disabled={hint}
                          className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg border border-line px-3 py-2 text-xs font-semibold text-fg hover:bg-sunken disabled:opacity-60"
                        >
                          <Lightbulb className="h-4 w-4" aria-hidden="true" />
                          {t('Hint: piece to move')}
                        </button>
                        <button
                          type="button"
                          onClick={reveal}
                          className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg border border-line px-3 py-2 text-xs font-semibold text-fg hover:bg-sunken"
                        >
                          <Eye className="h-4 w-4" aria-hidden="true" />
                          {t('Reveal')}
                        </button>
                      </>
                    )}
                    {(status === 'revealed' || status === 'solved') && (
                      <button
                        type="button"
                        onClick={retry}
                        className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-line px-3 py-2 text-xs font-semibold text-fg hover:bg-sunken"
                      >
                        <RotateCcw className="h-4 w-4" aria-hidden="true" />
                        {t('Replay')}
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={next}
                      disabled={loading}
                      className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg bg-ink px-3 py-2 text-xs font-semibold text-on-ink hover:bg-ink-strong disabled:opacity-60"
                    >
                      {loading ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> : <ArrowRight className="h-4 w-4" aria-hidden="true" />}
                      {t('Next puzzle')}
                    </button>
                  </div>
                </div>

                <div className="rounded-xl border border-line bg-surface p-4">
                  <p className="mb-2 text-xs font-medium text-fg-2">{t('Next puzzles')}</p>
                  <div className="grid grid-cols-4 rounded-lg bg-sunken p-0.5" role="group" aria-label={t('Puzzle theme')}>
                    {ANGLES.map((a) => (
                      <button
                        key={a.id}
                        type="button"
                        aria-pressed={angle === a.id}
                        onClick={() => setAngle(a.id)}
                        className={`rounded-md py-1.5 text-xs font-semibold transition-colors ${
                          angle === a.id ? 'bg-surface text-fg ring-1 ring-line' : 'text-fg-2 hover:text-fg'
                        }`}
                      >
                        {t(a.label)}
                      </button>
                    ))}
                  </div>
                  <a
                    href={puzzle.gameUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="mt-3 inline-flex items-center gap-1 text-xs text-fg-2 hover:text-fg"
                  >
                    {t('Source game on Lichess')}
                    <ExternalLink className="h-3 w-3" aria-hidden="true" />
                  </a>
                </div>
              </div>
            </div>
          )
        )}
      </div>
    </div>
  );
}
