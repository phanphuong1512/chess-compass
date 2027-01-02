'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowRight, Check, Loader2, Plus, X } from 'lucide-react';
import { Chess } from 'chess.js';
import { useI18n } from '@/components/i18n/I18nProvider';
import Dialog from '@/components/ui/Dialog';
import ChessBoard from '@/components/study/ChessBoard';
import SheetInput from '@/components/study/scoresheet/SheetInput';
import { db } from '@/lib/db';
import { cellKey, resolveSheetAsync, sheetPgn, type Pins, type SheetMove, type SheetResult, type SheetRow, type Side } from '@/lib/scoresheet/resolve';
import type { ImportedGame } from '@/types/chess';

const DRAFT_KEY = 'cc_sheet_draft';
const RESULTS = ['1-0', '0-1', '1/2-1/2'] as const;

interface Draft {
  rows: SheetRow[];
  pins: Pins;
  details: { white: string; black: string; result: string; date: string; event: string; side: 'white' | 'black' };
}

const today = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};
const emptyDetails = (): Draft['details'] => ({ white: '', black: '', result: '', date: today(), event: '', side: 'white' });

function readDraft(): Draft | null {
  try {
    const d = JSON.parse(localStorage.getItem(DRAFT_KEY) ?? 'null') as Draft | null;
    return d && Array.isArray(d.rows) && d.rows.length && d.details ? { rows: d.rows, pins: d.pins ?? {}, details: { ...emptyDetails(), ...d.details } } : null;
  } catch {
    return null;
  }
}

/** Scoresheet → game: read or type, check the doubtful moves, fill in the details, save and review. */
export default function ScoresheetDialog({ onClose, onSaved }: { onClose: () => void; onSaved: (game: ImportedGame) => void }) {
  const { t, tp } = useI18n();
  const [draft, setDraft] = useState<Draft | null>(readDraft);
  const [photos, setPhotos] = useState<string[]>([]);
  const [solved, setSolved] = useState<SheetResult | null>(null);
  const [solving, setSolving] = useState(false);
  const [picked, setPicked] = useState<{ row: number; side: Side } | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);
  const rows = draft?.rows;
  const pins = draft?.pins;

  useEffect(() => {
    try {
      // A closed dialog keeps the work: a scan is not repeated because of a stray click.
      if (draft) localStorage.setItem(DRAFT_KEY, JSON.stringify(draft));
    } catch {}
  }, [draft]);

  useEffect(() => {
    if (!rows || !pins) return;
    const control = new AbortController();
    setSolving(true);
    resolveSheetAsync(rows, pins, control.signal).then((next) => {
      if (!next || control.signal.aborted) return;
      setSolved(next);
      setSolving(false);
    });
    return () => control.abort();
  }, [rows, pins]);

  const byCell = useMemo(() => new Map((solved?.moves ?? []).map((m) => [cellKey(m.row, m.side), m])), [solved]);
  const doubtful = solved?.moves.filter((m) => m.status === 'check') ?? [];
  const count = (...s: SheetMove['status'][]) => solved?.moves.filter((m) => s.includes(m.status)).length ?? 0;
  const cell = picked ? byCell.get(cellKey(picked.row, picked.side)) ?? null : null;

  const setRows = (next: SheetRow[], nextPins = pins ?? {}) => setDraft((d) => d && { ...d, rows: next, pins: nextPins });
  const setDetails = (patch: Partial<Draft['details']>) => setDraft((d) => d && { ...d, details: { ...d.details, ...patch } });

  const nextDoubt = (after: { row: number; side: Side }) =>
    doubtful.find((m) => m.row > after.row || (m.row === after.row && m.side > after.side && after.side === 'w')) ??
    doubtful.find((m) => m.row !== after.row || m.side !== after.side) ??
    null;
  /** Fixes the move of a cell and goes on to the next doubtful one. */
  const pin = (at: { row: number; side: Side }, san: string) => {
    setDraft((d) => d && { ...d, pins: { ...d.pins, [cellKey(at.row, at.side)]: san } });
    const next = doubtful
      .filter((m) => m.row !== at.row || m.side !== at.side)
      .find((m) => m.row > at.row || (m.row === at.row && at.side === 'w'));
    setPicked(next ?? at);
  };
  const setText = (at: { row: number; side: Side }, value: string) => {
    if (!rows) return;
    const nextPins = { ...pins };
    delete nextPins[cellKey(at.row, at.side)];
    setRows(rows.map((r, i) => (i === at.row ? { ...r, [at.side]: value, struck: false } : r)), nextPins);
  };
  const insertRow = (index: number) => {
    if (!rows) return;
    const nextPins: Pins = {};
    for (const [key, san] of Object.entries(pins ?? {})) {
      const row = parseInt(key, 10);
      nextPins[cellKey(row >= index ? row + 1 : row, key.slice(-1) as Side)] = san;
    }
    setRows([...rows.slice(0, index), { w: '', b: '' }, ...rows.slice(index)], nextPins);
    setPicked({ row: index, side: 'w' });
  };
  const startOver = () => {
    localStorage.removeItem(DRAFT_KEY);
    setDraft(null);
    setSolved(null);
    setPicked(null);
    setPhotos([]);
  };

  const result = draft?.details.result || solved?.result || '';
  const save = async () => {
    if (!draft || !solved?.moves.length || !result) return;
    const d = draft.details;
    const white = d.white.trim() || t('White');
    const black = d.black.trim() || t('Black');
    const game: ImportedGame = {
      id: `pgn-sheet-${Date.now().toString(36)}`,
      platform: 'lichess',
      pgn: sheetPgn(solved.moves, { ...d, white, black, result }),
      white,
      black,
      result,
      date: d.date || today(),
      userSide: d.side,
    };
    try {
      await db.games.put(game);
      localStorage.removeItem(DRAFT_KEY);
      onSaved(game);
    } catch {
      setSaveError(t('Could not save the games in this browser.'));
    }
  };

  return (
    <Dialog onClose={onClose} labelledBy="sheet-title" align="top" className={`${draft ? 'max-w-6xl' : 'max-w-2xl'} p-4 sm:p-6`}>
      <div className="mb-4 flex items-start justify-between gap-4">
        <div>
          <h2 id="sheet-title" className="font-narrow text-xl font-bold text-fg">{t('Scan a scoresheet')}</h2>
          <p className="mt-0.5 text-sm text-fg-2">
            {draft ? t('Every move is checked against the rules. Fix the marked ones, then save.') : t('Turn a handwritten scoresheet into a game you can review.')}
          </p>
        </div>
        <button type="button" onClick={onClose} aria-label={t('Close')} className="rounded-lg p-1.5 text-fg-2 transition-colors hover:bg-fg/5 hover:text-fg">
          <X className="h-5 w-5" aria-hidden="true" />
        </button>
      </div>

      {!draft ? (
        <SheetInput
          onRows={(next, images) => {
            setPhotos(images);
            setDraft({ rows: next, pins: {}, details: emptyDetails() });
          }}
        />
      ) : !solved ? (
        <p className="flex min-h-64 items-center justify-center gap-2 text-sm text-fg-2">
          <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
          {t('Checking the moves…')}
        </p>
      ) : (
        <div className={`grid gap-5 ${photos.length ? 'md:grid-cols-[minmax(0,1fr)_20rem] lg:grid-cols-[minmax(0,1fr)_19rem_20rem]' : 'md:grid-cols-[minmax(0,1fr)_20rem]'}`}>
          {photos.length > 0 && (
            <details open className="order-4 min-w-0 md:col-span-2 lg:order-none lg:col-span-1">
              <summary className="cursor-pointer text-sm font-semibold text-fg">{t('Your photo')}</summary>
              <div className="mt-2 max-h-[65vh] space-y-2 overflow-auto rounded-lg border border-line bg-sunken">
                {photos.map((src, i) => (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img key={i} src={src} alt={t('Page {n}', { n: i + 1 })} className="w-full" />
                ))}
              </div>
            </details>
          )}

          <section aria-labelledby="sheet-moves" className="order-2 min-w-0 md:order-none">
            <div className="flex items-baseline justify-between gap-2">
              <h3 id="sheet-moves" className="text-sm font-semibold text-fg">{t('Moves')}</h3>
              {solving && <Loader2 className="h-3.5 w-3.5 animate-spin text-fg-3" aria-label={t('Checking the moves…')} />}
            </div>
            <p className="mt-0.5 text-xs tabular-nums text-fg-2" aria-live="polite">
              {t('{a} read as written, {b} corrected, {c} to check', { a: count('match'), b: count('fixed', 'chosen'), c: doubtful.length })}
            </p>
            {doubtful.length > 0 && !picked && (
              <div className="mt-2 rounded-lg border border-warn/40 p-3">
                <p className="text-sm text-fg">{tp(doubtful.length, '{n} move could be read in more than one way.', '{n} moves could be read in more than one way.')}</p>
                <button type="button" onClick={() => setPicked(doubtful[0])} className="btn-tactile mt-2 inline-flex items-center gap-1.5 px-3 text-xs">
                  {t('Check them one by one')}
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </div>
            )}
            <div className="mt-2 max-h-[46vh] overflow-y-auto rounded-lg border border-line md:max-h-[62vh]">
              <table className="w-full table-fixed text-sm tabular-nums">
                <thead className="sticky top-0 z-10 bg-surface text-xs text-fg-2">
                  <tr className="border-b border-line">
                    <th scope="col" className="w-9 py-1.5 text-center font-medium"><span className="sr-only">{t('Row')}</span></th>
                    <th scope="col" className="px-2 py-1.5 text-left font-medium">{t('White')}</th>
                    <th scope="col" className="px-2 py-1.5 text-left font-medium">{t('Black')}</th>
                  </tr>
                </thead>
                <tbody>
                  {draft.rows.map((r, i) => {
                    const out = solved.skippedRows.includes(i);
                    return (
                      <tr key={i} className="border-b border-line last:border-0">
                        <th scope="row" className="py-1 text-center text-xs font-normal text-fg-3">{i + 1}</th>
                        {out ? (
                          <td colSpan={2} className="px-1 py-1">
                            <button
                              type="button"
                              onClick={() => setRows(draft.rows.map((x, k) => (k === i ? { ...x, struck: false, skip: false } : x)))}
                              className="w-full rounded px-1 py-1 text-left text-xs text-fg-3 hover:bg-fg/5 hover:text-fg"
                              title={t('Use this row')}
                            >
                              <s>{[r.w, r.b].filter(Boolean).join(' ')}</s> <span>{t('left out')}</span>
                            </button>
                          </td>
                        ) : (
                          (['w', 'b'] as const).map((side) => (
                            <CellButton
                              key={side}
                              move={byCell.get(cellKey(i, side))}
                              text={r[side]}
                              active={picked?.row === i && picked.side === side}
                              onClick={() => setPicked({ row: i, side })}
                            />
                          ))
                        )}
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            <button type="button" onClick={() => insertRow(draft.rows.length)} className="mt-2 inline-flex items-center gap-1.5 text-xs font-semibold text-fg-2 hover:text-fg">
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              {t('Add a row')}
            </button>
            {solved.stoppedAt && (
              <p className="mt-2 text-xs text-warn">{t('No legal move fits from row {n} on. Check the moves before it.', { n: solved.stoppedAt.row + 1 })}</p>
            )}
          </section>

          <div className={`min-w-0 space-y-4 md:order-none ${picked ? 'order-1' : 'order-3'}`}>
            {picked ? (
              <CellEditor
                key={cellKey(picked.row, picked.side)}
                at={picked}
                move={cell}
                text={draft.rows[picked.row]?.[picked.side] ?? ''}
                fen={cell?.fenBefore ?? [...solved.moves].reverse().find((m) => m.row < picked.row || (m.row === picked.row && m.side < picked.side))?.fenAfter ?? new Chess().fen()}
                side={draft.details.side}
                onPin={(san) => pin(picked, san)}
                onText={(v) => setText(picked, v)}
                onSkipRow={() => {
                  setRows(draft.rows.map((x, k) => (k === picked.row ? { ...x, skip: true } : x)));
                  setPicked(null);
                }}
                onInsertRow={() => insertRow(picked.row)}
                onDone={() => setPicked(null)}
                onNext={nextDoubt(picked) ? () => setPicked(nextDoubt(picked)) : undefined}
              />
            ) : (
              <>
                <Details details={draft.details} result={result} onChange={setDetails} />
                {saveError && <p role="alert" className="text-sm text-loss">{saveError}</p>}
                <button type="button" onClick={save} disabled={!solved.moves.length || !result || solving} className="btn-primary w-full text-sm disabled:opacity-50">
                  {t('Save and review')}
                </button>
                {!result && <p className="text-xs text-fg-2">{t('Choose the result to save the game.')}</p>}
                <button type="button" onClick={startOver} className="w-full text-center text-xs font-semibold text-fg-2 hover:text-fg">
                  {t('Start over with another sheet')}
                </button>
              </>
            )}
          </div>
        </div>
      )}
    </Dialog>
  );
}

function CellButton({ move, text, active, onClick }: { move?: SheetMove; text: string; active: boolean; onClick: () => void }) {
  const { t } = useI18n();
  const changed = move && move.status !== 'match' && text && text !== move.san;
  const tone = move?.status === 'check' ? 'bg-warn/15 text-fg' : move?.status === 'fixed' || move?.status === 'chosen' ? 'text-win' : 'text-fg';
  return (
    <td className="p-0.5">
      <button
        type="button"
        onClick={onClick}
        aria-pressed={active}
        className={`flex min-h-8 w-full items-baseline gap-1.5 rounded px-1.5 py-1 text-left transition-colors hover:bg-fg/5 ${tone} ${active ? 'ring-2 ring-inset ring-ink' : ''}`}
      >
        <span className="font-semibold">{move?.san ?? (text ? '?' : '–')}</span>
        {changed && <s className="truncate text-xs text-fg-3">{text}</s>}
        {move?.status === 'check' && <span className="sr-only">{t('to check')}</span>}
      </button>
    </td>
  );
}

function CellEditor({
  at,
  move,
  text,
  fen,
  side,
  onPin,
  onText,
  onSkipRow,
  onInsertRow,
  onDone,
  onNext,
}: {
  at: { row: number; side: Side };
  move: SheetMove | null;
  text: string;
  fen: string;
  side: 'white' | 'black';
  onPin: (san: string) => void;
  onText: (v: string) => void;
  onSkipRow: () => void;
  onInsertRow: () => void;
  onDone: () => void;
  onNext?: () => void;
}) {
  const { t } = useI18n();
  const [value, setValue] = useState(text);
  const top = useRef<HTMLElement>(null);
  // On a phone the editor opens above the move list, out of sight of the tapped cell.
  useEffect(() => top.current?.scrollIntoView({ block: 'nearest' }), []);
  const legal = useMemo(() => new Chess(fen).moves().sort(), [fen]);
  const choices = move ? [move.san, ...move.alternatives] : [];
  const arrow = move ? [{ from: move.uci.slice(0, 2), to: move.uci.slice(2, 4), color: 'green' }] : [];
  return (
    <section ref={top} aria-label={t('Check this move')} className="space-y-3">
      <div>
        <h3 className="text-sm font-semibold text-fg">
          {at.side === 'w' ? t('Row {n}, White', { n: at.row + 1 }) : t('Row {n}, Black', { n: at.row + 1 })}
        </h3>
        <p className="mt-0.5 text-xs text-fg-2">
          {!move
            ? t('No legal move fits here yet.')
            : !text
              ? t('The cell is empty or could not be read.')
              : move.status === 'match'
                ? t('Read as written.')
                : move.status === 'chosen'
                  ? t('You chose {move}.', { move: move.san })
                  : t('The sheet says {text}. {move} fits the rules and the moves after it best.', { text, move: move.san })}
        </p>
      </div>
      <div className="mx-auto w-full max-w-64 md:max-w-none">
        <ChessBoard fen={fen} orientation={side} arrows={arrow} interactive resizable={false} sound={false} onMove={(m) => onPin(m.san)} />
      </div>
      <p className="text-xs text-fg-2">{t('Play the right move on the board, or pick it here.')}</p>
      {choices.length > 0 && (
        <div className="flex flex-wrap gap-1.5">
          {choices.map((san, i) => (
            <button key={san} type="button" onClick={() => onPin(san)} className={`btn-tactile inline-flex items-center gap-1.5 px-3 text-sm ${i === 0 ? 'text-win' : ''}`}>
              {i === 0 && <Check className="h-3.5 w-3.5" aria-hidden="true" />}
              {san}
            </button>
          ))}
        </div>
      )}
      <label className="flex items-center gap-2 text-xs text-fg-2">
        <span className="shrink-0">{t('Another legal move')}</span>
        <select value="" onChange={(e) => e.target.value && onPin(e.target.value)} className="h-9 min-w-0 flex-1 rounded-lg border border-line-strong bg-surface px-2 text-sm text-fg focus:border-ink">
          <option value="">{t('Choose…')}</option>
          {legal.map((san) => (
            <option key={san} value={san}>{san}</option>
          ))}
        </select>
      </label>
      <form
        className="flex items-center gap-2 text-xs text-fg-2"
        onSubmit={(e) => {
          e.preventDefault();
          onText(value.trim());
        }}
      >
        <label htmlFor="sheet-cell-text" className="shrink-0">{t('Written on the sheet')}</label>
        <input
          id="sheet-cell-text"
          value={value}
          maxLength={12}
          onChange={(e) => setValue(e.target.value)}
          autoComplete="off"
          autoCapitalize="off"
          spellCheck={false}
          className="h-9 w-full min-w-0 flex-1 rounded-lg border border-line-strong bg-canvas px-2 text-sm text-fg focus:border-ink"
        />
        <button type="submit" disabled={value.trim() === text} className="btn-tactile px-3 text-xs disabled:opacity-50">{t('Re-read')}</button>
      </form>
      <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs font-semibold text-fg-2">
        <button type="button" onClick={onSkipRow} className="py-1 hover:text-fg">{t('Leave this row out')}</button>
        <button type="button" onClick={onInsertRow} className="py-1 hover:text-fg">{t('Add a row above')}</button>
      </div>
      <div className="flex gap-2 border-t border-line pt-3">
        <button type="button" onClick={onDone} className="btn-tactile flex-1 px-3 text-xs">{t('Back to details')}</button>
        {onNext && (
          <button type="button" onClick={onNext} className="btn-tactile inline-flex flex-1 items-center justify-center gap-1.5 px-3 text-xs">
            {t('Next to check')}
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        )}
      </div>
    </section>
  );
}

function Details({ details: d, result, onChange }: { details: Draft['details']; result: string; onChange: (patch: Partial<Draft['details']>) => void }) {
  const { t } = useI18n();
  const field = 'mt-1 h-10 w-full min-w-0 rounded-lg border border-line-strong bg-canvas px-3 text-sm text-fg placeholder:text-fg-3 focus:border-ink';
  return (
    <div className="space-y-3">
      <div>
        <p id="sheet-side" className="text-xs font-medium text-fg-2">{t('Which side did you play?')}</p>
        <div role="group" aria-labelledby="sheet-side" className="seg-track mt-1 w-full">
          {(['white', 'black'] as const).map((s) => (
            <button key={s} type="button" aria-pressed={d.side === s} onClick={() => onChange({ side: s })} className={`seg-tab h-8 flex-1 text-sm ${d.side === s ? 'seg-tab-active' : ''}`}>
              {s === 'white' ? t('White') : t('Black')}
            </button>
          ))}
        </div>
      </div>
      <div className="grid grid-cols-2 gap-3">
        {(['white', 'black'] as const).map((s) => (
          <label key={s} className="text-xs font-medium text-fg-2">
            {s === 'white' ? t('White player') : t('Black player')}
            <input value={d[s]} maxLength={60} onChange={(e) => onChange({ [s]: e.target.value })} autoComplete="off" className={field} />
          </label>
        ))}
        <label className="text-xs font-medium text-fg-2">
          {t('Result')}
          <select value={result} onChange={(e) => onChange({ result: e.target.value })} className={field}>
            <option value="" disabled>{t('Choose…')}</option>
            {RESULTS.map((r) => (
              <option key={r} value={r}>{r === '1/2-1/2' ? '½-½' : r}</option>
            ))}
          </select>
        </label>
        <label className="text-xs font-medium text-fg-2">
          {t('Date')}
          <input type="date" value={d.date} onChange={(e) => onChange({ date: e.target.value })} className={field} />
        </label>
      </div>
      <label className="block text-xs font-medium text-fg-2">
        {t('Event (optional)')}
        <input value={d.event} maxLength={80} onChange={(e) => onChange({ event: e.target.value })} className={field} />
      </label>
    </div>
  );
}
