'use client';

import { useI18n } from '@/components/i18n/I18nProvider';
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Chess } from 'chess.js';
import { AlertTriangle, Check, ChevronFirst, ChevronLast, ChevronLeft, ChevronRight, ExternalLink, Loader2, X } from 'lucide-react';
import ChessBoard from './ChessBoard';
import { leavesRepertoireAt, type MasterGameRef } from '@/lib/chess/repertoireExtras';

interface Parsed {
  sans: string[];
  /** fens[i] = position before move i; fens[sans.length] = final position. */
  fens: string[];
  squares: Array<{ from: string; to: string }>;
  event: string;
}

function parsePgn(pgn: string): Parsed | null {
  try {
    const c = new Chess();
    c.loadPgn(pgn);
    const history = c.history({ verbose: true });
    const event = /\[Event "([^"]*)"\]/.exec(pgn)?.[1] ?? '';
    return {
      sans: history.map((m) => m.san),
      fens: [...history.map((m) => m.before), c.fen()],
      squares: history.map((m) => ({ from: m.from, to: m.to })),
      event: event === '?' ? '' : event,
    };
  } catch {
    return null;
  }
}

interface Props {
  title: string;
  color: 'white' | 'black';
  games: MasterGameRef[];
  loading: boolean;
  error: string | null;
  read: string[];
  /** Repertoire moves prepared in a position (SAN), to find where a game leaves it. */
  prepared: (fen: string) => string[];
  onRead: (id: string) => void;
  onClose: () => void;
}

/** Replays Lichess Masters games that reach the repertoire, marking where each leaves it. */
export default function MasterGamesDialog({ title, color, games, loading, error, read, prepared, onRead, onClose }: Props) {
  const { t, num } = useI18n();
  const [selected, setSelected] = useState<string | null>(null);
  const [cache, setCache] = useState<Record<string, Parsed | 'error'>>({});
  const [ply, setPly] = useState(0);
  const closeRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!selected && games.length > 0) setSelected((games.find((g) => !read.includes(g.id)) ?? games[0]).id);
  }, [games, read, selected]);

  useEffect(() => {
    closeRef.current?.focus();
  }, []);

  useEffect(() => {
    if (!selected || cache[selected]) return;
    let live = true;
    fetch(`/api/lichess/masters-pgn?id=${selected}`)
      .then((r) => r.json())
      .then((body: { success?: boolean; data?: string }) => {
        const parsed = body?.success && typeof body.data === 'string' ? parsePgn(body.data) : null;
        if (live) setCache((c) => ({ ...c, [selected]: parsed ?? 'error' }));
      })
      .catch(() => live && setCache((c) => ({ ...c, [selected]: 'error' })));
    return () => {
      live = false;
    };
  }, [selected, cache]);

  const game = games.find((g) => g.id === selected) ?? null;
  const parsed = selected && cache[selected] && cache[selected] !== 'error' ? (cache[selected] as Parsed) : null;
  const total = parsed?.sans.length ?? 0;
  const leaves = useMemo(() => (parsed ? leavesRepertoireAt(parsed.sans, parsed.fens, prepared) : null), [parsed, prepared]);

  // Start each game where it leaves the repertoire: the part worth reading.
  useEffect(() => {
    if (parsed) setPly(leaves !== null ? leaves : 0);
  }, [parsed, leaves]);

  useEffect(() => {
    if (parsed && selected && total > 0 && ply === total && !read.includes(selected)) onRead(selected);
  }, [ply, total, parsed, selected, read, onRead]);

  const go = useCallback((p: number) => setPly(Math.max(0, Math.min(total, p))), [total]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      else if (e.key === 'ArrowRight') go(ply + 1);
      else if (e.key === 'ArrowLeft') go(ply - 1);
      else if (e.key === 'Home') go(0);
      else if (e.key === 'End') go(total);
      else return;
      e.preventDefault();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [go, ply, total, onClose]);

  const fen = parsed ? parsed.fens[ply] : 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';
  const lastMove = parsed && ply > 0 ? parsed.squares[ply - 1] : null;
  const moveLabel = (i: number) => `${Math.floor(i / 2) + 1}${i % 2 === 0 ? '.' : '…'}`;
  const nav = 'inline-flex h-9 flex-1 items-center justify-center rounded-lg border border-line text-fg-2 transition-colors hover:bg-fg/5 hover:text-fg disabled:opacity-40';

  return (
    <div className="fixed inset-0 z-[120] flex items-start justify-center overflow-y-auto bg-scrim p-3 backdrop-blur-sm sm:items-center sm:p-6">
      <div role="dialog" aria-modal="true" aria-labelledby="masters-title" className="relative w-full max-w-[1240px] overflow-hidden rounded-2xl border border-line bg-surface shadow-2xl">
        <div className="flex items-start gap-3 border-b border-line px-5 py-3.5">
          <div className="min-w-0 flex-1">
            <h2 id="masters-title" className="truncate font-narrow text-lg font-bold text-fg">{title}</h2>
            <p className="truncate text-xs text-fg-2">
              {t('Games from the Lichess Masters database that reach your lines. {read}/{total} read.', { read: read.filter((id) => games.some((g) => g.id === id)).length, total: games.length })}
            </p>
          </div>
          <button ref={closeRef} type="button" onClick={onClose} aria-label={t('Close')} className="-mr-1.5 rounded-lg p-1.5 text-fg-2 hover:bg-fg/5 hover:text-fg">
            <X size={18} aria-hidden="true" />
          </button>
        </div>

        {loading && games.length === 0 ? (
          <div className="flex justify-center p-16">
            <Loader2 className="h-5 w-5 animate-spin text-fg-3" aria-label={t('Loading')} />
          </div>
        ) : games.length === 0 ? (
          <p className="p-8 text-center text-sm text-fg-2">{error ?? t('No master games reach these positions yet.')}</p>
        ) : (
          <div className="grid gap-4 p-4 sm:p-5 lg:grid-cols-[16rem_minmax(0,1fr)_17rem]">
            <ol className="max-h-56 space-y-1 overflow-y-auto lg:max-h-[calc(100dvh-12rem)]" aria-label={t('Master games')}>
              {games.map((g) => {
                const active = g.id === selected;
                const done = read.includes(g.id);
                return (
                  <li key={g.id}>
                    <button
                      type="button"
                      aria-current={active}
                      onClick={() => setSelected(g.id)}
                      className={`flex w-full items-start gap-2 rounded-lg border px-2.5 py-2 text-left transition-colors ${
                        active ? 'border-ink bg-ink/8' : 'border-transparent hover:bg-fg/5'
                      }`}
                    >
                      <span className={`mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full ${done ? 'bg-win text-on-ink' : 'border border-line-strong'}`} aria-label={done ? t('Read') : undefined}>
                        {done && <Check className="h-3 w-3" strokeWidth={3} aria-hidden="true" />}
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-xs font-semibold text-fg">{g.white}</span>
                        <span className="block truncate text-xs font-semibold text-fg">{g.black}</span>
                        <span className="mt-0.5 block text-2xs tabular-nums text-fg-3">
                          {g.result}{g.year ? ` · ${g.year}` : ''}
                        </span>
                      </span>
                    </button>
                  </li>
                );
              })}
            </ol>

            <div className="mx-auto w-full max-w-[620px]">
              <ChessBoard fitViewport={96} fen={fen} orientation={color} lastMove={lastMove} interactive={false} />
              <div className="mt-3 flex gap-2">
                <button type="button" className={nav} onClick={() => go(0)} disabled={ply === 0} aria-label={t('First move')}><ChevronFirst className="h-4 w-4" /></button>
                <button type="button" className={nav} onClick={() => go(ply - 1)} disabled={ply === 0} aria-label={t('Previous move')}><ChevronLeft className="h-4 w-4" /></button>
                <button type="button" className={nav} onClick={() => go(ply + 1)} disabled={ply >= total} aria-label={t('Next move')}><ChevronRight className="h-4 w-4" /></button>
                <button type="button" className={nav} onClick={() => go(total)} disabled={ply >= total} aria-label={t('Last move')}><ChevronLast className="h-4 w-4" /></button>
              </div>
            </div>

            <div className="flex min-w-0 flex-col gap-3">
              {game && (
                <div className="rounded-xl border border-line bg-canvas px-4 py-3">
                  <p className="text-sm font-semibold text-fg">
                    {game.white}{game.whiteRating ? <span className="font-normal tabular-nums text-fg-3"> {game.whiteRating}</span> : null}
                  </p>
                  <p className="text-sm font-semibold text-fg">
                    {game.black}{game.blackRating ? <span className="font-normal tabular-nums text-fg-3"> {game.blackRating}</span> : null}
                  </p>
                  <p className="mt-1 text-xs tabular-nums text-fg-2">
                    {[game.result, parsed?.event, game.year].filter(Boolean).join(' · ')}
                  </p>
                  {parsed && (
                    <p className={`mt-2 flex items-start gap-2 rounded-lg px-2.5 py-1.5 text-xs ${leaves === null ? 'bg-win/10 text-win' : 'bg-warn/10 text-warn'}`}>
                      {leaves === null ? <Check size={13} className="mt-0.5 shrink-0" aria-hidden="true" /> : <AlertTriangle size={13} className="mt-0.5 shrink-0" aria-hidden="true" />}
                      {leaves === null
                        ? t('The whole game stays inside your repertoire.')
                        : t('Leaves your repertoire at {move}.', { move: `${moveLabel(leaves)}${parsed.sans[leaves]}` })}
                    </p>
                  )}
                </div>
              )}
              {selected && cache[selected] === 'error' ? (
                <p className="rounded-xl border border-line bg-canvas p-3 text-sm text-loss">{t('Could not load this game.')}</p>
              ) : !parsed ? (
                <div className="flex justify-center p-6"><Loader2 className="h-4 w-4 animate-spin text-fg-3" aria-label={t('Loading')} /></div>
              ) : (
                <ol className="flex max-h-[34vh] flex-wrap content-start gap-x-1 gap-y-1 overflow-y-auto rounded-xl border border-line bg-canvas p-3 text-sm tabular-nums lg:max-h-[calc(100dvh-22rem)]" aria-label={t('Moves')}>
                  {parsed.sans.map((san, i) => (
                    <li key={i} className="flex items-baseline">
                      {i % 2 === 0 && <span className="mr-0.5 text-2xs text-fg-3">{Math.floor(i / 2) + 1}.</span>}
                      <button
                        type="button"
                        onClick={() => go(i + 1)}
                        className={`rounded px-1 ${
                          ply === i + 1 ? 'bg-ink text-on-ink' : i === leaves ? 'bg-warn/15 text-warn' : leaves === null || i < leaves ? 'text-fg' : 'text-fg-2 hover:text-fg'
                        }`}
                      >
                        {san}
                      </button>
                    </li>
                  ))}
                </ol>
              )}
              <div className="mt-auto flex items-center justify-between text-2xs text-fg-3">
                <span className="tabular-nums">{t('Move {n} of {total}', { n: num(Math.ceil(ply / 2)), total: num(Math.ceil(total / 2)) })}</span>
                {selected && (
                  <a href={`https://lichess.org/import/master/${selected}/${color}`} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 hover:text-fg">
                    Lichess <ExternalLink className="h-3 w-3" aria-hidden="true" />
                  </a>
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
