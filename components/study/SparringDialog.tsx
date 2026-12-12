'use client';

import { replyDelay } from '@/lib/board/prefs';
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Chess } from 'chess.js';
import { BookOpen, Cpu, Flag, Loader2, RotateCcw, Undo2, X, AlertTriangle } from 'lucide-react';
import { useI18n } from '@/components/i18n/I18nProvider';
import ChessBoard from './ChessBoard';
import { engineCandidates } from '@/lib/chess/stockfish';
import {
  phaseOf,
  pickBookMove,
  pickEngineMove,
  sampleLoss,
  type BookMove,
  type TwinProfile,
} from '@/lib/chess/twin';

export interface SparringSetup {
  title: string;
  subtitle: string;
  userColor: 'white' | 'black';
  profile: TwinProfile;
  /** The bot's own moves in a position (the player's games, or the repertoire). */
  bookFor: (fen: string) => BookMove[];
  /** Label for a book move, e.g. "Played in 12 of 40 games". */
  bookLabel: (move: BookMove, total: number) => string;
  /** Repertoire mode: the user's prepared moves here; a different move is flagged. */
  preparedFor?: (fen: string) => string[];
}

interface PlayedMove {
  san: string;
  fenAfter: string;
  from: string;
  to: string;
  by: 'user' | 'bot';
  source?: { kind: 'book'; label: string } | { kind: 'engine'; loss: number };
  /** Repertoire mode: the prepared move(s) when the user played something else. */
  offBook?: string[];
}

const START = new Chess().fen();

export default function SparringDialog({ setup, onClose }: { setup: SparringSetup; onClose: () => void }) {
  const { t } = useI18n();
  const [moves, setMoves] = useState<PlayedMove[]>([]);
  const [thinking, setThinking] = useState(false);
  const [engineDown, setEngineDown] = useState(false);
  const [resigned, setResigned] = useState(false);
  const gameId = useRef(0);
  const closeRef = useRef<HTMLButtonElement>(null);

  const fen = moves.length ? moves[moves.length - 1].fenAfter : START;
  const chess = useMemo(() => new Chess(fen), [fen]);
  const userTurn = (chess.turn() === 'w') === (setup.userColor === 'white');
  const over = chess.isGameOver() || resigned;
  const lastMove = moves.length ? { from: moves[moves.length - 1].from, to: moves[moves.length - 1].to } : null;

  useEffect(() => {
    closeRef.current?.focus();
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const botMove = useCallback(
    async (history: PlayedMove[]) => {
      const id = gameId.current;
      const before = history.length ? history[history.length - 1].fenAfter : START;
      const pos = new Chess(before);
      if (pos.isGameOver()) return;
      setThinking(true);
      let played: PlayedMove | null = null;

      const book = setup.bookFor(before);
      const pick = pickBookMove(book, Math.random);
      if (pick) {
        try {
          const m = pos.move(pick.san);
          const total = book.reduce((s, b) => s + b.count, 0);
          played = { san: m.san, fenAfter: pos.fen(), from: m.from, to: m.to, by: 'bot', source: { kind: 'book', label: setup.bookLabel(pick, total) } };
        } catch {
          played = null;
        }
      }
      if (!played) {
        let cands: Awaited<ReturnType<typeof engineCandidates>> = null;
        try {
          cands = await engineCandidates(before);
        } catch {
          cands = null;
        }
        if (!cands || cands.length === 0) {
          if (id === gameId.current) {
            setEngineDown(true);
            setThinking(false);
          }
          return;
        }
        const target = sampleLoss(setup.profile, phaseOf(before, history.length), Math.random);
        const c = pickEngineMove(cands, target, setup.profile)!;
        const best = Math.max(...cands.map((x) => x.score));
        const m = pos.move(c.san);
        played = { san: m.san, fenAfter: pos.fen(), from: m.from, to: m.to, by: 'bot', source: { kind: 'engine', loss: Math.max(0, best - c.score) } };
      }
      // A short pause so the reply is seen as a move, not a jump.
      await new Promise((r) => setTimeout(r, replyDelay(350)));
      if (id !== gameId.current) return;
      setMoves([...history, played]);
      setThinking(false);
    },
    [setup]
  );

  // The bot opens when the user plays Black.
  useEffect(() => {
    if (moves.length === 0 && setup.userColor === 'black' && !thinking) botMove([]);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [setup.userColor, moves.length]);

  const onUserMove = (m: { from: string; to: string; promotion?: string }) => {
    if (!userTurn || thinking || over) return;
    const pos = new Chess(fen);
    let res;
    try {
      res = pos.move({ from: m.from, to: m.to, promotion: m.promotion ?? 'q' });
    } catch {
      return;
    }
    const prepared = setup.preparedFor?.(fen) ?? [];
    const offBook = prepared.length > 0 && !prepared.includes(res.san) ? prepared : undefined;
    const next = [...moves, { san: res.san, fenAfter: pos.fen(), from: res.from, to: res.to, by: 'user' as const, offBook }];
    setMoves(next);
    if (!pos.isGameOver()) botMove(next);
  };

  const restart = () => {
    gameId.current++;
    setThinking(false);
    setResigned(false);
    setEngineDown(false);
    setMoves([]);
  };

  const takeBack = () => {
    gameId.current++;
    setThinking(false);
    // Back to the user's last turn: drop the bot reply and the user's move.
    let n = moves.length;
    while (n > 0 && moves[n - 1].by === 'bot') n--;
    if (n > 0) n--;
    setMoves(moves.slice(0, n));
  };

  const result = (() => {
    if (resigned) return t('You resigned.');
    if (chess.isCheckmate()) return userTurn ? t('Checkmate. {name} wins.', { name: setup.profile.name }) : t('Checkmate. You win.');
    if (chess.isDraw()) return t('Draw.');
    return null;
  })();

  const lastBot = [...moves].reverse().find((m) => m.by === 'bot');
  const lastUser = moves.length && moves[moves.length - 1].by === 'user' ? moves[moves.length - 1] : [...moves].reverse().find((m) => m.by === 'user');
  const bookMoves = moves.filter((m) => m.by === 'bot' && m.source?.kind === 'book').length;
  const botMoves = moves.filter((m) => m.by === 'bot').length;

  return (
    <div className="fixed inset-0 z-[120] overflow-y-auto bg-canvas">
      {/* Full-screen play view: the board sits on the page itself, not inside a floating card. */}
      <div role="dialog" aria-modal="true" aria-labelledby="sparring-title" className="mx-auto w-full max-w-[1320px]">
        <div className="flex items-start gap-3 border-b border-line px-5 py-3.5">
          <div className="min-w-0 flex-1">
            <h2 id="sparring-title" className="truncate font-narrow text-lg font-bold text-fg">{setup.title}</h2>
            <p className="truncate text-xs text-fg-2">{setup.subtitle}</p>
          </div>
          <button ref={closeRef} type="button" onClick={onClose} aria-label={t('Close')} className="-mr-1.5 rounded-lg p-1.5 text-fg-2 hover:bg-fg/5 hover:text-fg">
            <X size={18} aria-hidden="true" />
          </button>
        </div>

        <div className="grid gap-4 p-3 sm:p-4 lg:grid-cols-[minmax(0,1fr)_300px]">
          {/* The board takes all the height the screen allows. */}
          <div className="mx-auto w-full">
            <ChessBoard
              fitViewport={28}
              maxSize={1100}
              fen={fen}
              orientation={setup.userColor}
              lastMove={lastMove}
              onMove={onUserMove}
              interactive={userTurn && !thinking && !over}
            />
          </div>

          <div className="flex min-w-0 flex-col gap-3">
            <div className="rounded-xl border border-line bg-canvas px-4 py-3" role="status">
              {result ? (
                <p className="text-sm font-semibold text-fg">{result}</p>
              ) : engineDown ? (
                <p className="flex items-center gap-2 text-sm text-warn">
                  <AlertTriangle size={15} aria-hidden="true" />
                  {t('The engine could not start in this browser, so the bot cannot reply outside its book.')}
                </p>
              ) : thinking ? (
                <p className="flex items-center gap-2 text-sm text-fg-2">
                  <Loader2 size={15} className="animate-spin" aria-hidden="true" />
                  {t('{name} is thinking…', { name: setup.profile.name })}
                </p>
              ) : (
                <p className="text-sm text-fg-2">{userTurn ? t('Your move.') : t('Waiting…')}</p>
              )}
              {lastBot?.source && (
                <p className="mt-2 flex items-start gap-2 text-xs text-fg-2">
                  {lastBot.source.kind === 'book' ? (
                    <>
                      <BookOpen size={13} className="mt-0.5 shrink-0 text-win" aria-hidden="true" />
                      <span>
                        <span className="font-semibold text-fg">{lastBot.san}</span> · {lastBot.source.label}
                      </span>
                    </>
                  ) : (
                    <>
                      <Cpu size={13} className="mt-0.5 shrink-0 text-ink" aria-hidden="true" />
                      <span>
                        <span className="font-semibold text-fg">{lastBot.san}</span> ·{' '}
                        {lastBot.source.loss < 15
                          ? t('Engine move at their level: the best move here.')
                          : t('Engine move at their level: {n} centipawns below the best.', { n: Math.round(lastBot.source.loss) })}
                      </span>
                    </>
                  )}
                </p>
              )}
              {lastUser?.offBook && (
                <p className="mt-2 flex items-start gap-2 rounded-lg bg-warn/10 px-2.5 py-1.5 text-xs text-warn">
                  <AlertTriangle size={13} className="mt-0.5 shrink-0" aria-hidden="true" />
                  {t('{move} leaves your repertoire. Prepared: {prepared}.', { move: lastUser.san, prepared: lastUser.offBook.join(', ') })}
                </p>
              )}
            </div>

            <ol className="max-h-[38vh] min-h-[8rem] overflow-y-auto rounded-xl border border-line bg-canvas p-3 text-sm tabular-nums lg:max-h-none lg:flex-1">
              {Array.from({ length: Math.ceil(moves.length / 2) }, (_, i) => {
                const w = moves[i * 2];
                const b = moves[i * 2 + 1];
                const cell = (m?: PlayedMove) =>
                  m ? (
                    <span className={`inline-flex items-center gap-1 rounded px-1.5 ${m.offBook ? 'bg-warn/15 text-warn' : m.by === 'bot' ? 'text-fg-2' : 'text-fg'}`}>
                      {m.san}
                      {m.source?.kind === 'book' && <BookOpen size={10} className="text-win" aria-label={t('From their games')} />}
                    </span>
                  ) : null;
                return (
                  <li key={i} className="grid grid-cols-[2rem_1fr_1fr] py-0.5">
                    <span className="text-fg-3">{i + 1}.</span>
                    {cell(w)}
                    {cell(b)}
                  </li>
                );
              })}
              {moves.length === 0 && <li className="text-xs text-fg-3">{t('No moves yet.')}</li>}
            </ol>

            <div className="rounded-xl border border-line px-4 py-3 text-xs text-fg-2">
              <p className="flex items-center justify-between gap-2">
                <span>{t('Moves from the book')}</span>
                <span className="font-semibold text-fg tabular-nums">
                  {bookMoves}/{botMoves}
                </span>
              </p>
              <p className="mt-1.5 flex items-center justify-between gap-2">
                <span>{t('Playing strength')}</span>
                <span className="font-semibold text-fg tabular-nums">
                  {setup.profile.rating ? t('≈ {n} Elo', { n: setup.profile.rating }) : t('Unknown')}
                </span>
              </p>
              <p className="mt-1.5 flex items-center justify-between gap-2">
                <span>{t('Error model')}</span>
                <span className="font-semibold text-fg">
                  {setup.profile.errorSource === 'measured' ? t('Measured from their games') : t('From their rating')}
                </span>
              </p>
            </div>

            <div className="flex flex-wrap gap-2">
              <button type="button" onClick={takeBack} disabled={moves.length === 0 || resigned} className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg border border-line-strong px-3 py-2 text-xs font-semibold text-fg hover:border-ink disabled:opacity-40">
                <Undo2 size={14} aria-hidden="true" />
                {t('Take back')}
              </button>
              <button type="button" onClick={() => setResigned(true)} disabled={over || moves.length === 0} className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg border border-line-strong px-3 py-2 text-xs font-semibold text-fg hover:border-loss hover:text-loss disabled:opacity-40">
                <Flag size={14} aria-hidden="true" />
                {t('Resign')}
              </button>
              <button type="button" onClick={restart} className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg bg-ink px-3 py-2 text-xs font-semibold text-on-ink hover:bg-ink-strong">
                <RotateCcw size={14} aria-hidden="true" />
                {t('New game')}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
