'use client';

import { useI18n } from '@/components/i18n/I18nProvider';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Hand, RotateCcw, Trash2, X } from 'lucide-react';
import { STARTING_FEN } from '@/lib/chess/dag';
import {
  castlingAllowed,
  epCandidates,
  fenToPosition,
  positionProblem,
  positionToFen,
  squareName,
  type EditorPosition,
  type PieceChar,
} from '@/lib/chess/fenEditor';

type Tool = 'hand' | 'trash' | PieceChar;
const KINDS = ['k', 'q', 'r', 'b', 'n', 'p'] as const;
const KIND_NAME: Record<(typeof KINDS)[number], string> = { k: 'king', q: 'queen', r: 'rook', b: 'bishop', n: 'knight', p: 'pawn' };

/** One chessground piece image (the board's own piece set, whose CSS styles <piece> inside .cg-wrap). */
function PieceImg({ piece, className = '' }: { piece: PieceChar; className?: string }) {
  const ref = useRef<HTMLSpanElement>(null);
  const white = piece === piece.toUpperCase();
  const cls = `${KIND_NAME[piece.toLowerCase() as (typeof KINDS)[number]]} ${white ? 'white' : 'black'}`;
  useEffect(() => {
    const el = document.createElement('piece');
    el.className = cls;
    el.setAttribute('style', 'position:static;display:block;width:100%;height:100%;transform:none');
    ref.current?.replaceChildren(el);
  }, [cls]);
  return <span ref={ref} className={`cg-wrap pointer-events-none block !h-full !w-full ${className}`} aria-hidden="true" />;
}

interface Props {
  initialFen?: string;
  onClose: () => void;
  onAdd: (fen: string) => void;
}

/** Set up a position by FEN or by placing pieces, with side to move, castling and en passant. */
export default function AddPositionDialog({ initialFen = STARTING_FEN, onClose, onAdd }: Props) {
  const { t } = useI18n();
  const [pos, setPos] = useState<EditorPosition>(() => fenToPosition(initialFen) ?? fenToPosition(STARTING_FEN)!);
  const [fenText, setFenText] = useState(initialFen);
  const [fenBad, setFenBad] = useState(false);
  const [tool, setTool] = useState<Tool>('hand');
  const [toolColor, setToolColor] = useState<'w' | 'b'>('w');
  const [picked, setPicked] = useState<number | null>(null);

  const fen = useMemo(() => positionToFen(pos), [pos]);
  const problem = positionProblem(fen);
  const allowed = castlingAllowed(pos.board);
  const epOptions = epCandidates(pos.board, pos.turn);

  useEffect(() => {
    setFenText(fen);
    setFenBad(false);
  }, [fen]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [onClose]);

  const setBoard = (fn: (b: EditorPosition['board']) => void) =>
    setPos((p) => {
      const board = [...p.board];
      fn(board);
      return { ...p, board };
    });

  const pieceFor = (kind: (typeof KINDS)[number]): PieceChar => (toolColor === 'w' ? (kind.toUpperCase() as PieceChar) : kind);

  const onSquare = (i: number) => {
    if (tool === 'trash') return setBoard((b) => void (b[i] = null));
    if (tool === 'hand') {
      if (picked === null) {
        if (pos.board[i]) setPicked(i);
        return;
      }
      if (picked !== i) setBoard((b) => {
        b[i] = b[picked];
        b[picked] = null;
      });
      setPicked(null);
      return;
    }
    setBoard((b) => void (b[i] = b[i] === tool ? null : tool));
  };

  const applyFenText = (text: string) => {
    setFenText(text);
    const next = fenToPosition(text);
    setFenBad(!next);
    if (next) setPos(next);
  };

  const toolBtn = (active: boolean) =>
    `flex h-7 min-w-7 items-center justify-center rounded-md px-1.5 text-xs font-semibold transition-colors ${
      active ? 'bg-ink text-on-ink' : 'text-fg-2 hover:bg-fg/[0.06] hover:text-fg'
    }`;

  return (
    <div className="fixed inset-0 z-[120] flex items-start justify-center overflow-y-auto bg-scrim p-3 backdrop-blur-sm sm:items-center sm:p-6" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div role="dialog" aria-modal="true" aria-labelledby="add-position-title" className="relative w-full max-w-[26rem] rounded-2xl border border-line bg-surface p-4 sm:p-5 shadow-2xl">
        <button type="button" onClick={onClose} aria-label={t('Close')} className="absolute right-3 top-3 rounded-md p-1.5 text-fg-3 hover:bg-fg/[0.06] hover:text-fg">
          <X className="h-4 w-4" />
        </button>
        <h2 id="add-position-title" className="text-center text-base font-bold text-fg">{t('Add position')}</h2>

        <label className="mt-4 block text-2xs font-medium text-fg-3" htmlFor="add-position-fen">FEN</label>
        <div className="mt-1 flex items-center gap-1.5">
          <input
            id="add-position-fen"
            value={fenText}
            onChange={(e) => applyFenText(e.target.value)}
            spellCheck={false}
            className={`min-w-0 flex-1 rounded-lg border bg-canvas px-3 py-2 font-mono text-xs text-fg outline-none focus:border-ink ${fenBad ? 'border-loss' : 'border-line-strong'}`}
          />
          <button type="button" onClick={() => applyFenText(STARTING_FEN)} title={t('Reset to the starting position')} aria-label={t('Reset to the starting position')} className="rounded-md p-1.5 text-fg-3 hover:bg-fg/[0.06] hover:text-fg">
            <RotateCcw className="h-4 w-4" />
          </button>
        </div>

        <p className="mt-3 text-2xs font-medium text-fg-3">{t('Board editor')}</p>
        <div className="mt-1 flex flex-wrap items-center gap-0.5 rounded-lg border border-line p-1">
          <button type="button" className={toolBtn(tool === 'hand')} onClick={() => setTool('hand')} title={t('Move pieces')} aria-label={t('Move pieces')}>
            <Hand className="h-4 w-4" />
          </button>
          <button type="button" className={toolBtn(tool === 'trash')} onClick={() => setTool('trash')} title={t('Remove pieces')} aria-label={t('Remove pieces')}>
            <Trash2 className="h-4 w-4" />
          </button>
          <span className="mx-1 h-5 w-px bg-line" aria-hidden="true" />
          <button type="button" className={toolBtn(toolColor === 'w')} onClick={() => setToolColor('w')}>{t('White')}</button>
          <button type="button" className={toolBtn(toolColor === 'b')} onClick={() => setToolColor('b')}>{t('Black')}</button>
          <span className="mx-1 h-5 w-px bg-line" aria-hidden="true" />
          {KINDS.map((k) => {
            const piece = pieceFor(k);
            return (
              <button key={k} type="button" className={`${toolBtn(tool === piece)} w-7 p-0.5`} onClick={() => setTool(piece)} aria-label={t(KIND_NAME[k])}>
                <PieceImg piece={piece} />
              </button>
            );
          })}
        </div>

        <div className="mt-2 grid aspect-square w-full grid-cols-8 overflow-hidden rounded-md border border-line">
          {pos.board.map((p, i) => {
            const dark = (Math.floor(i / 8) + (i % 8)) % 2 === 1;
            const name = squareName(i);
            return (
              <button
                key={i}
                type="button"
                onClick={() => onSquare(i)}
                aria-label={p ? `${name} ${p}` : name}
                className={`relative ${picked === i ? 'ring-2 ring-inset ring-ink' : ''}`}
                style={{ background: dark ? 'var(--board-dark)' : 'var(--board-light)' }}
              >
                {p && <PieceImg piece={p} />}
                {i % 8 === 7 && <span className="absolute right-0.5 top-0 text-[0.55rem] font-semibold text-fg-3">{name[1]}</span>}
                {i >= 56 && <span className="absolute bottom-0 left-0.5 text-[0.55rem] font-semibold text-fg-3">{name[0]}</span>}
              </button>
            );
          })}
        </div>

        <div className="mt-3 space-y-3 rounded-lg border border-line p-3">
          <div>
            <p className="text-2xs font-medium text-fg-3">{t('Side to move')}</p>
            <div className="mt-1 grid grid-cols-2 gap-2">
              {(['w', 'b'] as const).map((s) => (
                <button
                  key={s}
                  type="button"
                  aria-pressed={pos.turn === s}
                  onClick={() => setPos((p) => ({ ...p, turn: s, ep: null }))}
                  className={`rounded-lg border px-3 py-2 text-xs font-semibold transition-colors ${pos.turn === s ? 'border-ink bg-ink text-on-ink' : 'border-line-strong text-fg hover:bg-fg/[0.04]'}`}
                >
                  {s === 'w' ? t('White to move') : t('Black to move')}
                </button>
              ))}
            </div>
          </div>
          <div>
            <p className="text-2xs font-medium text-fg-3">{t('Castling')}</p>
            <div className="mt-1 flex flex-wrap gap-x-4 gap-y-1.5">
              {([['K', 'White O-O'], ['Q', 'White O-O-O'], ['k', 'Black O-O'], ['q', 'Black O-O-O']] as const).map(([k, label]) => (
                <label key={k} className={`flex items-center gap-1.5 text-xs ${allowed[k] ? 'text-fg' : 'text-fg-3'}`}>
                  <input
                    type="checkbox"
                    disabled={!allowed[k]}
                    checked={pos.castling[k] && allowed[k]}
                    onChange={(e) => setPos((p) => ({ ...p, castling: { ...p.castling, [k]: e.target.checked } }))}
                    className="h-3.5 w-3.5 accent-[var(--ink)]"
                  />
                  {t(label)}
                </label>
              ))}
            </div>
          </div>
          <div>
            <label className="text-2xs font-medium text-fg-3" htmlFor="add-position-ep">{t('En passant')}</label>
            <select
              id="add-position-ep"
              value={pos.ep && epOptions.includes(pos.ep) ? pos.ep : ''}
              onChange={(e) => setPos((p) => ({ ...p, ep: e.target.value || null }))}
              className="mt-1 w-full rounded-lg border border-line-strong bg-canvas px-2.5 py-2 text-xs text-fg outline-none focus:border-ink"
            >
              <option value="">-</option>
              {epOptions.map((sq) => (
                <option key={sq} value={sq}>{sq}</option>
              ))}
            </select>
          </div>
        </div>

        <div className="mt-4 flex items-center justify-between gap-3">
          <p className="min-w-0 text-2xs text-loss" role="status">{fenBad ? t('Invalid FEN') : problem ? t(problem) : ''}</p>
          <button
            type="button"
            disabled={!!problem || fenBad}
            onClick={() => onAdd(fen)}
            className="shrink-0 rounded-lg bg-ink px-4 py-2 text-sm font-bold text-on-ink transition-opacity disabled:cursor-not-allowed disabled:opacity-40"
          >
            {t('Add position')}
          </button>
        </div>
      </div>
    </div>
  );
}
