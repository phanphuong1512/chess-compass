'use client';

import { FlipBoardIcon } from '@/components/icons/FlipBoardIcon';
import { useI18n } from '@/components/i18n/I18nProvider';
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Chess } from 'chess.js';
import {
  BookOpen,
  ChevronDown,
  ChevronsLeft,
  ChevronsRight,
  ChevronLeft,
  ChevronRight,
  Copy,
  Cpu,
  KeyRound,
  ListTree,
  Loader2,
  PieChart,
  RefreshCw,
} from 'lucide-react';
import type { FSRSCard, Repertoire, RepertoireEdge, RepertoireNode } from '@/types/chess';
import { RepertoireDAG, STARTING_FEN, fenToNodeId } from '@/lib/chess/dag';
import { extractRepertoireLines } from '@/lib/chess/repertoireTree';
import { lookupOpeningByFen } from '@/lib/chess/openings';
import { useStockfishLive, type FormattedPvMove } from '@/lib/chess/useStockfishLive';
import { useBoardKeyNav } from '@/lib/chess/useBoardKeyNav';
import {
  buildLineTree,
  coursesAt,
  dominantStatus,
  linesThrough,
  mergeMoveRows,
  repertoireMovesAt,
  reviewLine,
  type LineStatus,
  type RepLine,
} from '@/lib/chess/explorer';
import { loadAllCourses } from '@/lib/chess/libraryCourses';
import type { CourseSource } from '@/lib/chess/explorer';
import ChessBoard from './ChessBoard';
import EvalBar from './EvalBar';
import LiveEngineBar from './LiveEngineBar';
import LineSunburst, { STATUS_LABEL } from './LineSunburst';
import { useOpeningDatabase, type DatabaseSource } from './useOpeningDatabase';

interface Props {
  repertoires: Repertoire[];
  allNodes: RepertoireNode[];
  allEdges: RepertoireEdge[];
  cards: FSRSCard[];
}

type Side = 'white' | 'black';

const compact = new Intl.NumberFormat('en', { notation: 'compact', maximumFractionDigits: 1 });
const SIDE_KEY = 'cc_explorer_side';
const STATUS_DOT: Record<LineStatus, string> = { clean: 'bg-win', shaky: 'bg-warn', weak: 'bg-loss', unlearned: 'bg-line-strong' };
const LIST_CAP = 12;
/** Database moves shown before "Show more": enough for the usual candidates, short enough to keep the panel on screen. */
const MOVE_CAP = 6;

function Panel({
  title,
  action,
  children,
  className = '',
  bodyClassName = '',
}: {
  title: React.ReactNode;
  action?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
  bodyClassName?: string;
}) {
  return (
    <section className={`rounded-xl border border-line bg-surface ${className}`}>
      <header className="flex min-h-[2.75rem] items-center justify-between gap-3 border-b border-line px-3 py-1.5">
        <h3 className="flex min-w-0 items-center gap-1 text-sm font-semibold text-fg">{title}</h3>
        {action}
      </header>
      <div className={`px-3 py-2 ${bodyClassName}`}>{children}</div>
    </section>
  );
}

function Segmented<T extends string>({
  value,
  options,
  onChange,
  label,
}: {
  value: T;
  options: Array<{ id: T; label: React.ReactNode; title?: string }>;
  onChange: (v: T) => void;
  label: string;
}) {
  return (
    <div role="group" aria-label={label} className="inline-flex rounded-lg bg-sunken p-0.5">
      {options.map((o) => (
        <button
          key={o.id}
          type="button"
          aria-pressed={value === o.id}
          title={o.title}
          onClick={() => onChange(o.id)}
          className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-semibold transition-colors ${
            value === o.id ? 'bg-raised text-fg ring-1 ring-line' : 'text-fg-2 hover:text-fg'
          }`}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

/** White / draw / Black split of database games. */
function WdbBar({ white, draws, black }: { white: number; draws: number; black: number }) {
  const { t } = useI18n();
  const total = white + draws + black;
  if (!total) return <div className="h-4 rounded bg-sunken" />;
  const pct = (n: number) => Math.round((n / total) * 100);
  return (
    <div
      className="flex h-4 overflow-hidden rounded border border-line text-2xs font-semibold tabular-nums"
      role="img"
      aria-label={t('White wins {w}%, draws {d}%, Black wins {b}%', { w: pct(white), d: pct(draws), b: pct(black) })}
    >
      <div className="flex items-center justify-center bg-side-w text-side-b" style={{ width: `${pct(white)}%` }}>
        {pct(white) >= 18 ? `${pct(white)}%` : ''}
      </div>
      <div className="flex items-center justify-center bg-draw text-on-ink" style={{ width: `${pct(draws)}%` }}>
        {pct(draws) >= 18 ? `${pct(draws)}%` : ''}
      </div>
      <div className="flex items-center justify-center bg-side-b text-side-w" style={{ width: `${pct(black)}%` }}>
        {pct(black) >= 18 ? `${pct(black)}%` : ''}
      </div>
    </div>
  );
}

function TokenForm({ onSave }: { onSave: (token: string) => Promise<string | null> }) {
  const { t } = useI18n();
  const [token, setToken] = useState('');
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  return (
    <form
      className="mt-3 flex flex-col gap-2 sm:flex-row"
      onSubmit={async (e) => {
        e.preventDefault();
        setBusy(true);
        setMsg(await onSave(token));
        setBusy(false);
      }}
    >
      <input
        type="password"
        value={token}
        onChange={(e) => setToken(e.target.value)}
        placeholder="lip_…"
        aria-label={t('Lichess personal access token')}
        autoComplete="off"
        spellCheck={false}
        className="min-w-0 flex-1 rounded-lg border border-line bg-canvas px-3 py-1.5 text-sm text-fg"
      />
      <button type="submit" disabled={busy} className="rounded-lg bg-ink px-3 py-1.5 text-xs font-semibold text-on-ink hover:bg-ink-strong disabled:opacity-60">
        {busy ? t('Checking…') : t('Save token')}
      </button>
      <a
        href="https://lichess.org/account/oauth/token/create?description=Chess+Compass+Explorer"
        target="_blank"
        rel="noreferrer"
        className="self-center text-xs font-semibold text-ink hover:underline"
      >
        {t('Create one on Lichess')}
      </a>
      {msg && (
        <p role="alert" className="text-xs text-loss sm:basis-full">
          {t(msg)}
        </p>
      )}
    </form>
  );
}

export default function ExplorerView({ repertoires, allNodes, allEdges, cards }: Props) {
  const { t, tp } = useI18n();
  const [side, setSideState] = useState<Side>('white');
  const [rootFen, setRootFen] = useState(STARTING_FEN);
  const [moves, setMoves] = useState<string[]>([]);
  const [cursor, setCursor] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [engineOn, setEngineOn] = useState(false);
  const [boardChosen, setBoardChosen] = useState<number | null>(null);
  const boardColRef = useRef<HTMLDivElement>(null);
  const [linesView, setLinesView] = useState<'list' | 'coverage'>('list');
  const [linesTab, setLinesTab] = useState<'lines' | 'courses'>('lines');
  const [source, setSource] = useState<DatabaseSource>('masters');
  const [openRep, setOpenRep] = useState<string | null>(null);
  const [showAllMoves, setShowAllMoves] = useState(false);
  const [fenDraft, setFenDraft] = useState<string | null>(null);
  const [fenError, setFenError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    const s = localStorage.getItem(SIDE_KEY);
    if (s === 'white' || s === 'black') setSideState(s);
  }, []);
  const setSide = (s: Side) => {
    setSideState(s);
    localStorage.setItem(SIDE_KEY, s);
  };

  // Position after the first `cursor` moves.
  const { fen, lastMove, plyOffset } = useMemo(() => {
    const chess = new Chess(rootFen);
    const startPly = (Number(rootFen.split(' ')[5] || 1) - 1) * 2 + (rootFen.split(' ')[1] === 'b' ? 1 : 0);
    let last: { from: string; to: string } | null = null;
    for (const san of moves.slice(0, cursor)) {
      const mv = chess.move(san);
      last = { from: mv.from, to: mv.to };
    }
    return { fen: chess.fen(), lastMove: last, plyOffset: startPly };
  }, [rootFen, moves, cursor]);

  const play = useCallback(
    (san: string) => {
      if (moves[cursor] === san) {
        setCursor((c) => c + 1);
        return;
      }
      setMoves((prev) => [...prev.slice(0, cursor), san]);
      setCursor((c) => c + 1);
    },
    [moves, cursor]
  );

  const playPath = useCallback(
    (path: string[]) => {
      if (!path.length) return;
      const next = [...moves.slice(0, cursor), ...path];
      const keep = moves.slice(0, next.length).join(' ') === next.join(' ') ? moves : next;
      setMoves(keep);
      setCursor(next.length);
    },
    [moves, cursor]
  );

  const go = useCallback((to: number) => setCursor(Math.max(0, Math.min(moves.length, to))), [moves.length]);

  useBoardKeyNav({
    enabled: moves.length > 0,
    onPrev: () => go(cursor - 1),
    onNext: () => go(cursor + 1),
    onFirst: () => go(0),
    onLast: () => go(moves.length),
  });

  // Repertoire lines of the chosen colour.
  const repLines = useMemo<RepLine[]>(() => {
    const dag = new RepertoireDAG(allNodes, allEdges);
    return repertoires
      .filter((r) => r.color === side)
      .flatMap((r) => extractRepertoireLines(dag, r.id).map((line) => ({ line, repertoireId: r.id, repertoireName: r.name })));
  }, [repertoires, allNodes, allEdges, side]);

  const cardsByNode = useMemo(() => new Map(cards.map((c) => [c.nodeId, c])), [cards]);
  const review = useCallback((l: RepLine) => reviewLine(l.line, cardsByNode, side), [cardsByNode, side]);

  const through = useMemo(() => linesThrough(repLines, fen), [repLines, fen]);
  const repMoves = useMemo(() => repertoireMovesAt(repLines, fen), [repLines, fen]);
  const db = useOpeningDatabase(fen, source);
  const rows = useMemo(() => mergeMoveRows(repMoves, db.result), [repMoves, db.result]);
  const [courseSources, setCourseSources] = useState<CourseSource[]>([]);
  useEffect(() => {
    let alive = true;
    loadAllCourses()
      .then((all) => alive && setCourseSources(all))
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, []);
  const courses = useMemo(() => coursesAt(courseSources, fen), [courseSources, fen]);
  const tree = useMemo(() => buildLineTree(through, fen, review, cardsByNode, 8, side), [through, fen, review, cardsByNode, side]);

  const engine = useStockfishLive(fen, engineOn);

  const opening = useMemo(() => lookupOpeningByFen(fen) ?? db.result?.opening ?? null, [fen, db.result]);
  const positionName = opening ? `${opening.eco} ${opening.name}` : cursor === 0 && rootFen === STARTING_FEN ? t('Starting position') : t('Position');

  const maxLines = Math.max(1, ...rows.map((r) => r.yourLines));
  const shownRows = showAllMoves ? rows : rows.slice(0, MOVE_CAP);
  const ownMoveSet = new Set(repMoves.map((m) => m.san));

  const arrows = useMemo(() => {
    const list: Array<{ from: string; to: string; color: string }> = [];
    for (const m of repMoves.slice(0, 4)) list.push({ from: m.uci.slice(0, 2), to: m.uci.slice(2, 4), color: 'blue' });
    for (const m of (db.result?.moves ?? []).filter((x) => !ownMoveSet.has(x.san)).slice(0, 3))
      list.push({ from: m.uci.slice(0, 2), to: m.uci.slice(2, 4), color: 'grey' });
    if (engineOn) for (const a of engine.bestMoveArrows.slice(0, 1)) list.push({ ...a, color: 'green' });
    return list;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [repMoves, db.result, engineOn, engine.bestMoveArrows]);

  // Lines grouped by repertoire for the list view.
  const byRep = useMemo(() => {
    const map = new Map<string, { id: string; name: string; lines: RepLine[] }>();
    for (const l of through) {
      const g = map.get(l.repertoireId) ?? { id: l.repertoireId, name: l.repertoireName, lines: [] };
      g.lines.push(l);
      map.set(l.repertoireId, g);
    }
    return [...map.values()].sort((a, b) => b.lines.length - a.lines.length);
  }, [through]);

  const orientation: Side = flipped ? (side === 'white' ? 'black' : 'white') : side;
  const currentId = fenToNodeId(fen);
  const sideRepCount = repertoires.filter((r) => r.color === side).length;

  const copyFen = async () => {
    try {
      await navigator.clipboard.writeText(fen);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      setCopied(false);
    }
  };

  const loadFen = (value: string) => {
    try {
      const c = new Chess(value.trim());
      setRootFen(c.fen());
      setMoves([]);
      setCursor(0);
      setFenDraft(null);
      setFenError(null);
    } catch {
      setFenError(t('That FEN is not a legal position.'));
    }
  };

  const jumpToLine = (l: RepLine) => {
    const idx = l.line.moves.findIndex((m) => fenToNodeId(m.fromFen) === currentId);
    if (idx >= 0) playPath(l.line.moves.slice(idx).map((m) => m.san));
  };

  /** Room kept under the board for the controls, the move list, the FEN row and the page padding. */
  const EXPLORER_BELOW_BOARD = 176;
  const navBtn = 'inline-flex h-9 w-10 items-center justify-center rounded-md text-fg-2 transition-colors hover:bg-sunken hover:text-fg disabled:opacity-40 disabled:hover:bg-transparent';

  return (
    <div className="mx-auto w-full max-w-[1280px]">
      <header className="mb-3 flex flex-wrap items-center justify-between gap-3">
        <div className="flex min-w-0 items-baseline gap-3">
          <h2 className="font-narrow text-xl font-bold text-fg">{t('Opening explorer')}</h2>
          <p className="hidden truncate text-xs text-fg-3 md:block">{t('Your repertoire, your review history and the database for any position.')}</p>
        </div>
        <Segmented
          label={t('Repertoire colour')}
          value={side}
          onChange={setSide}
          options={[
            { id: 'white', label: t('My White') },
            { id: 'black', label: t('My Black') },
          ]}
        />
      </header>

      {/* The board column is sized from the viewport height, so the board, its controls
          and the top of the data column fit on one screen without scrolling. */}
      <div className="grid gap-5 lg:grid-cols-[minmax(0,min(36rem,calc(100dvh-18rem)))_minmax(0,1fr)]">
        {/* Board column */}
        <div ref={boardColRef} className="space-y-2 lg:sticky lg:top-4 lg:self-start">
          <div className="mx-auto flex w-full gap-2" style={boardChosen ? { maxWidth: `min(100%, ${boardChosen + (engineOn ? 24 : 0)}px)` } : undefined}>
            {engineOn && (
              <div className="w-4 shrink-0">
                <EvalBar score={engine.engineScore} orientation={orientation} />
              </div>
            )}
            <div className="min-w-0 flex-1">
              <ChessBoard
                align="start"
                onChosenSize={setBoardChosen}
                boundsRef={boardColRef}
                boundsInset={engineOn ? 24 : 0}
                fitViewport={EXPLORER_BELOW_BOARD}
                fen={fen}
                orientation={orientation}
                lastMove={lastMove}
                arrows={arrows}
                onMove={(m) => play(m.san)}
              />
            </div>
          </div>

          {/* Nav centred under the board; the engine toggle sits at the right. */}
          <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-2">
            <div />
            <div className="flex items-center rounded-lg border border-line bg-surface p-0.5">
              <button type="button" className={navBtn} onClick={() => go(0)} disabled={cursor === 0} aria-label={t('First move')}>
                <ChevronsLeft className="h-4 w-4" aria-hidden="true" />
              </button>
              <button type="button" className={navBtn} onClick={() => go(cursor - 1)} disabled={cursor === 0} aria-label={t('Previous move')}>
                <ChevronLeft className="h-4 w-4" aria-hidden="true" />
              </button>
              <button type="button" className={navBtn} onClick={() => go(cursor + 1)} disabled={cursor >= moves.length} aria-label={t('Next move')}>
                <ChevronRight className="h-4 w-4" aria-hidden="true" />
              </button>
              <button type="button" className={navBtn} onClick={() => go(moves.length)} disabled={cursor >= moves.length} aria-label={t('Last move')}>
                <ChevronsRight className="h-4 w-4" aria-hidden="true" />
              </button>
              <button type="button" className={navBtn} onClick={() => setFlipped((f) => !f)} aria-label={t('Flip board')}>
                <FlipBoardIcon className="h-4 w-4" />
              </button>
            </div>
            <button
              type="button"
              onClick={() => setEngineOn((v) => !v)}
              aria-pressed={engineOn}
              className={`inline-flex items-center gap-1.5 justify-self-end rounded-lg border px-3 py-2 text-xs font-semibold transition-colors ${
                engineOn ? 'border-ink bg-ink/10 text-ink' : 'border-line text-fg-2 hover:text-fg'
              }`}
            >
              <Cpu className="h-4 w-4" aria-hidden="true" />
              {t('Engine')}
            </button>
          </div>

          {/* Move list */}
          <ol className="flex min-h-[2.25rem] flex-wrap items-center gap-x-1 gap-y-1 rounded-lg border border-line bg-surface px-2 py-1.5 text-sm tabular-nums" aria-label={t('Moves played')}>
            <li>
              <button type="button" onClick={() => go(0)} className={`rounded px-1.5 py-0.5 text-xs ${cursor === 0 ? 'bg-ink text-on-ink' : 'text-fg-3 hover:text-fg'}`}>
                {t('Start')}
              </button>
            </li>
            {moves.map((san, i) => {
              const ply = plyOffset + i;
              const num = ply % 2 === 0 ? `${Math.floor(ply / 2) + 1}.` : i === 0 ? `${Math.floor(ply / 2) + 1}…` : '';
              const active = i === cursor - 1;
              return (
                <li key={`${i}-${san}`} className="flex items-baseline">
                  {num && <span className="mr-0.5 text-2xs text-fg-3">{num}</span>}
                  <button
                    type="button"
                    onClick={() => go(i + 1)}
                    className={`rounded px-1 py-0.5 ${active ? 'bg-ink text-on-ink' : i < cursor ? 'text-fg hover:bg-sunken' : 'text-fg-3 hover:bg-sunken'}`}
                  >
                    {san}
                  </button>
                </li>
              );
            })}
          </ol>

          {/* FEN */}
          <div>
            <div className="flex items-center gap-2">
              <label htmlFor="explorer-fen" className="text-xs font-semibold text-fg-3">
                FEN
              </label>
              <input
                id="explorer-fen"
                value={fenDraft ?? fen}
                onChange={(e) => {
                  setFenDraft(e.target.value);
                  setFenError(null);
                }}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') loadFen(e.currentTarget.value);
                  if (e.key === 'Escape') setFenDraft(null);
                }}
                onBlur={() => {
                  if (fenDraft === fen) setFenDraft(null);
                }}
                spellCheck={false}
                autoComplete="off"
                title={t('Paste a FEN and press Enter to explore it. Arrow keys step through moves.')}
                className="min-w-0 flex-1 truncate rounded-lg border border-line bg-surface px-2.5 py-1.5 text-xs tabular-nums text-fg"
              />
              <button
                type="button"
                onClick={copyFen}
                aria-label={t('Copy FEN')}
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-line text-fg-2 hover:text-fg"
              >
                <Copy className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>
            <p className="mt-1 min-h-[1rem] text-2xs text-fg-3" aria-live="polite">
              {fenError ? <span className="text-loss">{fenError}</span> : copied ? 'FEN copied.' : fenDraft !== null ? 'Press Enter to load this position.' : ''}
            </p>
          </div>
        </div>

        {/* Data column */}
        {/* On large screens the data column is one screen tall: engine and database moves keep
            their size and the lines panel takes the rest, scrolling inside itself. */}
        <div className="min-w-0 space-y-3 lg:flex lg:h-[calc(100dvh-8.5rem)] lg:flex-col lg:space-y-0 lg:gap-3 lg:overflow-y-auto">
          <div className="flex shrink-0 flex-wrap items-baseline justify-between gap-2">
            <p className="font-narrow text-lg font-bold text-fg">{positionName}</p>
            <p className="text-xs tabular-nums text-fg-3">
              {side === 'white'
                ? tp(through.length, '{n} of your White lines pass here', '{n} of your White lines pass here')
                : tp(through.length, '{n} of your Black lines pass here', '{n} of your Black lines pass here')}
            </p>
          </div>

          {engineOn && (
            <div className="shrink-0">
            <LiveEngineBar
              engine={engine}
              fen={fen}
              orientation={orientation}
              onPlayMoves={(pv: FormattedPvMove[]) => playPath(pv.map((m) => m.san))}
              defaultShowLines
              showToggle={false}
            />
            </div>
          )}

          <Panel
            className="shrink-0"
            title={t('Moves here')}
            action={
              <Segmented
                label={t('Database')}
                value={source}
                onChange={setSource}
                options={[
                  { id: 'masters', label: t('Masters'), title: t('Over-the-board games of 2200+ players') },
                  { id: 'lichess', label: t('Lichess players'), title: t('Rated Lichess games, 1600 and up') },
                ]}
              />
            }
          >
            <div className="mb-1 flex flex-wrap items-center gap-x-4 gap-y-1 text-2xs text-fg-3">
              <span className="inline-flex items-center gap-1.5">
                <span aria-hidden="true" className="h-1.5 w-4 rounded-full bg-ink" /> {t('your lines')}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span aria-hidden="true" className="h-1.5 w-4 rounded-full bg-fg-3" /> {t('share of database games')}
              </span>
              {db.loading && <Loader2 className="h-3.5 w-3.5 animate-spin" aria-label={t('Loading database')} />}
            </div>

            {rows.length === 0 && !db.loading ? (
              <p className="rounded-lg border border-dashed border-line px-3 py-5 text-center text-sm text-fg-3">
                {db.needsToken
                  ? t('No offline data for this position. Add a Lichess token to see database moves.')
                  : db.error
                    ? t(db.error)
                    : t('No games and no lines of yours reach this position.')}
              </p>
            ) : (
              <table className="w-full table-fixed text-sm">
                <thead className="sr-only">
                  <tr>
                    <th>{t('Move')}</th>
                    <th>{t('Your lines')}</th>
                    <th>{t('Database')}</th>
                    <th>{t('Results')}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {shownRows.map((r) => (
                    <tr key={r.san} className="group cursor-pointer hover:bg-sunken" onClick={() => play(r.san)}>
                      <td className="w-14 py-1 pl-1 align-middle">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            play(r.san);
                          }}
                          className={`font-semibold tabular-nums ${r.yourLines ? 'text-fg' : 'text-fg-2'} group-hover:text-ink`}
                        >
                          {r.san}
                        </button>
                      </td>
                      <td className="py-1 pr-3 align-middle">
                        <div className="space-y-0.5">
                          <div className="h-1.5 rounded-full bg-sunken">
                            {r.yourLines > 0 && <div className="h-1.5 rounded-full bg-ink" style={{ width: `${(r.yourLines / maxLines) * 100}%` }} />}
                          </div>
                          <div className="h-1.5 rounded-full bg-sunken">
                            {r.share !== null && r.share > 0 && <div className="h-1.5 rounded-full bg-fg-3" style={{ width: `${Math.max(2, r.share)}%` }} />}
                          </div>
                          {r.repertoires.length > 0 && (
                            <p className="truncate text-2xs text-fg-3">
                              {r.repertoires[0]}
                              {r.repertoires.length > 1 ? ` ${t('and {n} more', { n: r.repertoires.length - 1 })}` : ''}
                            </p>
                          )}
                        </div>
                      </td>
                      <td className="w-24 py-1 text-right align-middle text-2xs leading-tight tabular-nums">
                        <span className="block text-fg">{r.yourLines ? tp(r.yourLines, '{n} line', '{n} lines') : <span className="text-fg-3">{t('not in your lines')}</span>}</span>
                        <span className="block text-fg-3">
                          {r.share !== null ? `${r.share}%, ${compact.format(r.games)}` : t('no games')}
                        </span>
                      </td>
                      <td className="hidden w-36 py-1 pl-3 align-middle sm:table-cell">
                        <WdbBar white={r.white} draws={r.draws} black={r.black} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
            {rows.length > MOVE_CAP && (
              <button type="button" onClick={() => setShowAllMoves((v) => !v)} className="mt-1 text-xs font-semibold text-ink hover:underline">
                {showAllMoves ? t('Show fewer moves') : t('Show {n} more moves', { n: rows.length - MOVE_CAP })}
              </button>
            )}
            {(db.offline || db.needsToken) && (
              <div className="mt-3 rounded-lg bg-sunken px-3 py-2.5 text-xs text-fg-2">
                <p className="flex items-center gap-1.5">
                  <KeyRound className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  {db.offline ? t('Lichess is unreachable, so these are Masters games from a saved copy of the Lichess Masters database.') : t('The Lichess database needs a free token.')}{' '}
                  {t('A Lichess token (no permissions needed) unlocks live numbers.')}
                </p>
                <TokenForm onSave={db.saveToken} />
              </div>
            )}
            {db.error && rows.length > 0 && (
              <button type="button" onClick={db.retry} className="mt-2 inline-flex items-center gap-1 text-xs font-semibold text-ink">
                <RefreshCw className="h-3 w-3" aria-hidden="true" /> {t('Retry database')}
              </button>
            )}
          </Panel>

          <Panel
            title={
              <span role="tablist" aria-label={t('Lines through this position')} className="flex items-center gap-1">
                {(
                  [
                    { id: 'lines', label: t('Your lines'), count: through.length },
                    { id: 'courses', label: t('Library courses'), count: courses.length },
                  ] as const
                ).map((tb) => (
                  <button
                    key={tb.id}
                    type="button"
                    role="tab"
                    id={`explorer-tab-${tb.id}`}
                    aria-selected={linesTab === tb.id}
                    aria-controls="explorer-lines-panel"
                    onClick={() => setLinesTab(tb.id)}
                    className={`inline-flex items-center gap-1 rounded-md px-2 py-1 text-sm transition-colors ${
                      linesTab === tb.id ? 'bg-sunken font-semibold text-fg' : 'font-medium text-fg-3 hover:text-fg'
                    }`}
                  >
                    {tb.id === 'courses' && <BookOpen className="h-3.5 w-3.5" aria-hidden="true" />}
                    {tb.label} <span className="font-normal tabular-nums text-fg-3">({tb.count})</span>
                  </button>
                ))}
              </span>
            }
            className="lg:flex lg:min-h-[11rem] lg:flex-1 lg:flex-col"
            bodyClassName="lg:min-h-0 lg:flex-1 lg:overflow-y-auto"
            action={
              linesTab === 'lines' && (
              <Segmented
                label={t('Lines view')}
                value={linesView}
                onChange={setLinesView}
                options={[
                  { id: 'list', label: <ListTree className="h-3.5 w-3.5" aria-label={t('List')} />, title: t('List') },
                  { id: 'coverage', label: <PieChart className="h-3.5 w-3.5" aria-label={t('Coverage chart')} />, title: t('Coverage chart') },
                ]}
              />
              )
            }
          >
            <div id="explorer-lines-panel" role="tabpanel" aria-labelledby={`explorer-tab-${linesTab}`}>
            {linesTab === 'courses' ? (
              courses.length === 0 ? (
                <p className="py-2 text-sm text-fg-3">{t('No library course reaches this position.')}</p>
              ) : (
                <ul className="divide-y divide-line">
                  {courses.map((c) => (
                    <li key={c.id} className="flex items-center justify-between gap-3 py-2">
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold text-fg">{c.title}</p>
                        <p className="text-xs text-fg-3">
                          {c.color === 'white' ? tp(c.lines, 'For White, {n} line through here', 'For White, {n} lines through here') : tp(c.lines, 'For Black, {n} line through here', 'For Black, {n} lines through here')}
                        </p>
                      </div>
                      <div className="flex shrink-0 gap-1">
                        {c.next.slice(0, 3).map((n) => (
                          <button
                            key={n.san}
                            type="button"
                            onClick={() => play(n.san)}
                            className="rounded-md border border-line px-2 py-1 text-xs font-semibold tabular-nums text-fg hover:border-ink hover:text-ink"
                            aria-label={tp(n.lines, 'Play {move}, {n} line of {course}', 'Play {move}, {n} lines of {course}', { move: n.san, course: c.title })}
                          >
                            {n.san} <span className="font-normal text-fg-3">{n.lines}</span>
                          </button>
                        ))}
                        {c.next.length === 0 && <span className="text-xs text-fg-3">{t('ends here')}</span>}
                      </div>
                    </li>
                  ))}
                </ul>
              )
            ) : through.length === 0 ? (
              <p className="rounded-lg border border-dashed border-line px-3 py-5 text-center text-sm text-fg-3">
                {sideRepCount === 0
                  ? side === 'white'
                    ? t('You have no White repertoire yet. Build one in My Repertoire or copy a course from the Library.')
                    : t('You have no Black repertoire yet. Build one in My Repertoire or copy a course from the Library.')
                  : side === 'white'
                    ? t('None of your White lines reach this position.')
                    : t('None of your Black lines reach this position.')}
              </p>
            ) : linesView === 'coverage' ? (
              <LineSunburst
                tree={tree}
                startPly={plyOffset + cursor}
                centerLabel={cursor === 0 ? t('Here') : moves[cursor - 1]}
                onPlay={playPath}
              />
            ) : (
              <ul className="divide-y divide-line">
                {byRep.map((g, gi) => {
                  const open = openRep === null ? gi === 0 : openRep === g.id;
                  const reviews = g.lines.map(review);
                  const counts = { clean: 0, shaky: 0, weak: 0, unlearned: 0 } as Record<LineStatus, number>;
                  reviews.forEach((r) => counts[r.status]++);
                  return (
                    <li key={g.id} className="py-1">
                      <button
                        type="button"
                        aria-expanded={open}
                        onClick={() => setOpenRep(open ? '' : g.id)}
                        className="flex w-full items-center gap-2 rounded-md px-1 py-2 text-left hover:bg-sunken"
                      >
                        <ChevronDown className={`h-4 w-4 shrink-0 text-fg-3 transition-transform ${open ? '' : '-rotate-90'}`} aria-hidden="true" />
                        <span className="min-w-0 flex-1 truncate font-semibold text-fg">{g.name}</span>
                        <span className="flex h-1.5 w-24 overflow-hidden rounded-full bg-sunken" aria-hidden="true">
                          {(['clean', 'shaky', 'weak', 'unlearned'] as const).map((s) =>
                            counts[s] ? <span key={s} className={STATUS_DOT[s]} style={{ width: `${(counts[s] / g.lines.length) * 100}%` }} /> : null
                          )}
                        </span>
                        <span className="w-16 text-right text-xs tabular-nums text-fg-3">{tp(g.lines.length, '{n} line', '{n} lines')}</span>
                      </button>
                      {open && (
                        <ul className="mb-1 ml-6 space-y-0.5">
                          {g.lines.slice(0, LIST_CAP).map((l, i) => {
                            const st = reviews[i].status;
                            const idx = l.line.moves.findIndex((m) => fenToNodeId(m.fromFen) === currentId);
                            const rest = idx >= 0 ? l.line.moves.slice(idx, idx + 6) : [];
                            return (
                              <li key={l.line.id}>
                                <button
                                  type="button"
                                  onClick={() => jumpToLine(l)}
                                  disabled={rest.length === 0}
                                  className="flex w-full items-center gap-2.5 rounded-md px-2 py-1.5 text-left text-sm hover:bg-sunken disabled:cursor-default disabled:hover:bg-transparent"
                                  title={t(STATUS_LABEL[st])}
                                >
                                  <span aria-hidden="true" className={`h-2 w-2 shrink-0 rounded-full ${STATUS_DOT[st]}`} />
                                  <span className="sr-only">{t(STATUS_LABEL[st])}:</span>
                                  <span className="min-w-0 flex-1 truncate text-fg">{l.line.title}</span>
                                  <span className="hidden truncate text-xs tabular-nums text-fg-3 sm:block sm:max-w-[45%]">
                                    {rest.length ? rest.map((m) => m.san).join(' ') : t('ends here')}
                                  </span>
                                </button>
                              </li>
                            );
                          })}
                          {g.lines.length > LIST_CAP && (
                            <li className="px-2 py-1 text-xs text-fg-3">
                              {t('{n} more lines. Play a move to narrow them down.', { n: g.lines.length - LIST_CAP })}
                            </li>
                          )}
                        </ul>
                      )}
                    </li>
                  );
                })}
              </ul>
            )}
            {linesTab === 'lines' && through.length > 0 && linesView === 'list' && (
              <p className="mt-2 flex flex-wrap gap-x-3 gap-y-1 text-2xs text-fg-3">
                {(['clean', 'shaky', 'weak', 'unlearned'] as const).map((s) => (
                  <span key={s} className="inline-flex items-center gap-1">
                    <span aria-hidden="true" className={`h-1.5 w-1.5 rounded-full ${STATUS_DOT[s]}`} />
                    {t(STATUS_LABEL[s])}
                  </span>
                ))}
                <span>{t('Status of the branch: {status}.', { status: t(STATUS_LABEL[dominantStatus(tree.status)]).toLowerCase() })}</span>
              </p>
            )}
            </div>
          </Panel>
        </div>
      </div>
    </div>
  );
}
