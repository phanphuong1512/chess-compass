'use client';

import { useI18n } from '@/components/i18n/I18nProvider';
import React, { useState, useMemo, useRef, useEffect } from 'react';
import { useOpeningBook } from '@/components/study/useOpeningBook';
import {
  GitBranch,
  ListOrdered,
  Crosshair,
  ChevronDown,
  ChevronUp,
  Sparkles,
  Trash2,
  Star,
} from 'lucide-react';
import { Chess } from 'chess.js';
import type { ChessColor, RepertoireEdge } from '@/types/chess';
import { RepertoireDAG, STARTING_FEN, fenToNodeId, dedupeEdges } from '@/lib/chess/dag';
import { localizeComment } from '@/lib/chess/library/localize';
import { computeRepertoireCoverage, coverageScope, coverageTitle, formatCoverage, type RepertoireGap } from '@/lib/chess/chessbookBuilder';
import type { ChessFlareEnrichedCandidate } from '@/lib/chess/chessflareHeuristics';
import { ClassificationIcon } from '@/components/icons/MoveClassificationIcons';
import { SanMoveFigurine } from '@/components/icons/ChessPieceIcons';
import { GraphMoveHoverCard, GraphMoveMenu, type GraphMoveInfo } from './GraphMoveCard';
import { GraphMovePill, GraphRootMarker, GRAPH_EDGE_ACTIVE, GRAPH_EDGE_IDLE, graphEdgeWidth } from './GraphMovePill';

interface InlineStudyDockProps {
  dag: RepertoireDAG;
  repertoireId: string;
  repertoireColor: ChessColor;
  allEdges: RepertoireEdge[];
  currentFen: string;
  moveHistory: RepertoireEdge[];
  currentMoveIndex: number;
  targetGames?: number;
  ratingBracket?: string;
  candidateMoves?: ChessFlareEnrichedCandidate[];
  collapsed: boolean;
  onToggleCollapse: () => void;
  onJumpToMoveIndex: (idx: number) => void;
  onSelectGraphPath: (edges: RepertoireEdge[], targetFen: string) => void;
  onJumpToGap: (gap: RepertoireGap) => void;
  onPlayMove: (san: string) => void;
  onDeleteMove?: (edge: RepertoireEdge) => void | Promise<void>;
  onPromoteMove?: (edge: RepertoireEdge) => void | Promise<void>;
  onHoverMove?: (uci: string | null) => void;
  /** Height of the open dock's body in px (the user drags it). */
  bodyHeight?: number;
}

interface CompactTreeNode {
  key: string;
  nodeId: string;
  fen: string;
  /** Position before this node's move. */
  parentFen: string;
  ply: number;
  moveNumber: number;
  isWhite: boolean;
  san: string;
  edge: RepertoireEdge | null;
  edgesFromRoot: RepertoireEdge[];
  children: CompactTreeNode[];
  col: number;
  row: number;
  x: number;
  y: number;
  isGapNode: boolean;
}

const COL_W = 86;
const ROW_H = 32;
const PAD_X = 24;
const PAD_Y = 20;
const PILL_W = 70;
const PILL_H = 22;
const ROOT_W = 22;

export default function InlineStudyDock({
  dag,
  repertoireId,
  repertoireColor,
  allEdges,
  currentFen,
  moveHistory,
  currentMoveIndex,
  targetGames = 50,
  ratingBracket = '1600-1800',
  candidateMoves = [],
  collapsed,
  onToggleCollapse,
  onJumpToMoveIndex,
  onSelectGraphPath,
  onJumpToGap,
  onPlayMove,
  onDeleteMove,
  onPromoteMove,
  onHoverMove,
  bodyHeight = 196,
}: InlineStudyDockProps) {
  const { t, tp, locale } = useI18n();
  const [dockTab, setDockTab] = useState<'graph' | 'reading'>('graph');
  const [gapCursor, setGapCursor] = useState(0);
  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const [hover, setHover] = useState<{ n: CompactTreeNode; x: number; y: number } | null>(null);
  const [menu, setMenu] = useState<{ n: CompactTreeNode; x: number; y: number } | null>(null);
  const hoverTimer = useRef<number | null>(null);
  const lastHoverClosedAt = useRef<number>(0);
  useEffect(() => () => {
    if (hoverTimer.current) window.clearTimeout(hoverTimer.current);
  }, []);

  const currentNodeId = fenToNodeId(currentFen);
  const activeEdge =
    currentMoveIndex >= 0 && currentMoveIndex < moveHistory.length
      ? moveHistory[currentMoveIndex]
      : null;

  const bookVersion = useOpeningBook();
  const coverage = useMemo(() => {
    return computeRepertoireCoverage(
      dag,
      repertoireId,
      repertoireColor,
      targetGames,
      ratingBracket
    );
  }, [dag, repertoireId, repertoireColor, targetGames, ratingBracket, bookVersion]);

  // Set of active node IDs along current moveHistory up to currentMoveIndex
  const activePathNodeIds = useMemo(() => {
    const set = new Set<string>([fenToNodeId(STARTING_FEN)]);
    const limit = Math.min(currentMoveIndex, moveHistory.length - 1);
    for (let i = 0; i <= limit; i++) {
      set.add(moveHistory[i].toNodeId);
    }
    set.add(currentNodeId);
    return set;
  }, [moveHistory, currentMoveIndex, currentNodeId]);

  const gapNodeSet = useMemo(() => {
    return new Set(coverage.gaps.map((g) => g.nodeId));
  }, [coverage.gaps]);

  // Build compact horizontal graph from repertoire DAG
  const graphLayout = useMemo(() => {
    const rootId = fenToNodeId(STARTING_FEN);
    const repEdges = dedupeEdges(allEdges.filter((e) => e.repertoireId === repertoireId))
      .sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0));

    const childrenByFrom = new Map<string, RepertoireEdge[]>();
    for (const e of repEdges) {
      const list = childrenByFrom.get(e.fromNodeId) ?? [];
      list.push(e);
      childrenByFrom.set(e.fromNodeId, list);
    }

    const flatNodes: CompactTreeNode[] = [];
    const edgesToDraw: Array<{
      from: CompactTreeNode;
      to: CompactTreeNode;
      isActive: boolean;
    }> = [];

    const MAX_PLY = 16;
    const MAX_NODES = 75;
    let nodeCounter = 0;

    const rootNode: CompactTreeNode = {
      key: 'root',
      nodeId: rootId,
      fen: STARTING_FEN,
      parentFen: STARTING_FEN,
      ply: 0,
      moveNumber: 1,
      isWhite: false,
      san: '',
      edge: null,
      edgesFromRoot: [],
      children: [],
      col: 0,
      row: 0,
      x: PAD_X,
      y: PAD_Y,
      isGapNode: false,
    };

    const buildChildren = (
      parent: CompactTreeNode,
      visitedAncestors: Set<string>
    ) => {
      if (parent.ply >= MAX_PLY || nodeCounter >= MAX_NODES) return;
      const outEdges = childrenByFrom.get(parent.nodeId) ?? [];

      for (const e of outEdges) {
        if (nodeCounter >= MAX_NODES) break;
        if (visitedAncestors.has(e.toNodeId)) continue;

        let nextFen = dag.getNode(e.toNodeId)?.fen;
        if (!nextFen) {
          try {
            const c = new Chess(parent.fen);
            const mv = c.move(e.san);
            if (mv) nextFen = c.fen();
          } catch {}
        }
        if (!nextFen) continue;

        nodeCounter++;
        const nextPly = parent.ply + 1;
        const nextVisited = new Set(visitedAncestors);
        nextVisited.add(e.toNodeId);

        const childNode: CompactTreeNode = {
          key: `${parent.key}_${e.san}_${nodeCounter}`,
          nodeId: e.toNodeId,
          fen: nextFen,
          parentFen: parent.fen,
          ply: nextPly,
          moveNumber: Math.ceil(nextPly / 2),
          isWhite: nextPly % 2 === 1,
          san: e.san,
          edge: e,
          edgesFromRoot: [...parent.edgesFromRoot, e],
          children: [],
          col: nextPly,
          row: 0,
          x: PAD_X + nextPly * COL_W,
          y: PAD_Y,
          isGapNode: gapNodeSet.has(e.toNodeId),
        };

        parent.children.push(childNode);
        buildChildren(childNode, nextVisited);
      }
    };

    buildChildren(rootNode, new Set([rootId]));

    // Assign compact Y rows via DFS leaf stacking
    let nextLeafRow = 0;
    const assignRows = (node: CompactTreeNode): number => {
      flatNodes.push(node);
      if (node.children.length === 0) {
        node.row = nextLeafRow++;
        node.y = PAD_Y + node.row * ROW_H;
        return node.row;
      }
      // First child aligns cleanly with parent row!
      const childRows = node.children.map((ch) => assignRows(ch));
      node.row = childRows[0];
      node.y = PAD_Y + node.row * ROW_H;
      for (const ch of node.children) {
        edgesToDraw.push({
          from: node,
          to: ch,
          isActive:
            activePathNodeIds.has(node.nodeId) && activePathNodeIds.has(ch.nodeId),
        });
      }
      return node.row;
    };

    assignRows(rootNode);

    const maxCol = Math.max(4, ...flatNodes.map((n) => n.col));
    const maxRow = Math.max(2, ...flatNodes.map((n) => n.row));
    const width = PAD_X * 2 + (maxCol + 1) * COL_W;
    const height = PAD_Y * 2 + (maxRow + 1) * ROW_H;

    return { flatNodes, edgesToDraw, maxCol, width, height };
  }, [allEdges, repertoireId, dag, activePathNodeIds, gapNodeSet]);

  // Keep selected graph node gently scrolled into view
  useEffect(() => {
    if (collapsed || dockTab !== 'graph' || !scrollContainerRef.current) return;
    const active = graphLayout.flatNodes.find((n) => n.nodeId === currentNodeId);
    if (!active) return;
    const el = scrollContainerRef.current;
    const targetLeft = Math.max(0, active.x - el.clientWidth / 2 + PILL_W / 2);
    const targetTop = Math.max(0, active.y - el.clientHeight / 2 + PILL_H / 2);
    el.scrollTo({ left: targetLeft, top: targetTop, behavior: 'smooth' });
  }, [currentNodeId, collapsed, dockTab, graphLayout.flatNodes]);

  const handleNextGap = () => {
    if (coverage.gaps.length === 0) return;
    const idx = gapCursor % coverage.gaps.length;
    onJumpToGap(coverage.gaps[idx]);
    setGapCursor((idx + 1) % coverage.gaps.length);
  };

  // Bottom reply chips (unprepared or top book candidates at currentFen, like `c5 | d6 | f6`)
  const bottomReplyChips = useMemo(() => {
    if (candidateMoves.length === 0) return [];
    const existingSan = new Set(
      dag.getEdgesFrom(currentNodeId, repertoireId).map((e) => e.san)
    );
    const unprepared = candidateMoves.filter((m) => !existingSan.has(m.san));
    const pool = unprepared.length > 0 ? unprepared : candidateMoves;
    return pool.slice(0, 4);
  }, [candidateMoves, dag, currentNodeId, repertoireId]);

  // Group moveHistory into paired Reading rows (#, White, Black)
  const readingRows = useMemo(() => {
    const rows: Array<{
      moveNum: number;
      white?: { edge: RepertoireEdge; index: number };
      black?: { edge: RepertoireEdge; index: number };
    }> = [];
    for (let i = 0; i < moveHistory.length; i += 2) {
      rows.push({
        moveNum: Math.floor(i / 2) + 1,
        white: { edge: moveHistory[i], index: i },
        black: moveHistory[i + 1]
          ? { edge: moveHistory[i + 1], index: i + 1 }
          : undefined,
      });
    }
    return rows;
  }, [moveHistory]);

  const infoFor = (n: CompactTreeNode): GraphMoveInfo => ({
    label: `${n.moveNumber}${n.isWhite ? '.' : '...'} ${n.san}`,
    fenBefore: n.parentFen,
    fenAfter: n.fen,
    uci: n.edge?.uci ?? '',
    isWhite: n.isWhite,
    reach: coverage.nodeIncidenceMap.get(n.nodeId),
  });

  return (
    <div className="shrink-0 border-t border-fg/[0.08] bg-surface flex flex-col">
      {hover && !menu && <GraphMoveHoverCard info={infoFor(hover.n)} anchor={{ x: hover.x, y: hover.y }} />}
      {menu && (
        <GraphMoveMenu
          info={infoFor(menu.n)}
          anchor={{ x: menu.x, y: menu.y }}
          onClose={() => setMenu(null)}
          onDelete={menu.n.edge && onDeleteMove ? () => onDeleteMove(menu.n.edge!) : undefined}
        />
      )}
      {/* Top Bar: Reading | Graph tabs + Next line to prepare CTA + Collapse */}
      <div className="h-9 px-3 border-b border-fg/[0.06] bg-canvas flex items-center justify-between gap-2 shrink-0">
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => setDockTab('reading')}
            className={`flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-md px-2.5 py-1 text-xs font-bold transition-colors cursor-pointer ${
              dockTab === 'reading'
                ? 'bg-fg/10 text-fg'
                : 'text-fg-2 hover:text-fg'
            }`}
          >
            <ListOrdered className="h-3.5 w-3.5" />
            <span>{t('Reading')}</span>
          </button>
          <button
            type="button"
            onClick={() => setDockTab('graph')}
            className={`flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-md px-2.5 py-1 text-xs font-bold transition-colors cursor-pointer ${
              dockTab === 'graph'
                ? 'bg-fg/10 text-fg'
                : 'text-fg-2 hover:text-fg'
            }`}
          >
            <GitBranch className="h-3.5 w-3.5 text-ink" />
            <span>{t('Graph')}</span>
          </button>

          {activeEdge && activeEdge.sortOrder > 0 && onPromoteMove && (
            <div className="flex items-center gap-1 ml-1.5 pl-2 border-l border-fg/10">
              <span className="hidden lg:inline text-2xs font-mono font-bold text-fg">
                {activeEdge.san}
              </span>
              {activeEdge.sortOrder > 0 && onPromoteMove && (
                <button
                  type="button"
                  onClick={() => onPromoteMove(activeEdge)}
                  className="flex items-center gap-1 rounded bg-ink/15 hover:bg-ink/25 border border-ink/35 px-1.5 py-0.5 text-2xs font-bold text-ink transition-colors cursor-pointer"
                  title={t('Make {move} the main line', { move: activeEdge.san })}
                >
                  <Star className="h-3 w-3" />
                  <span className="hidden xl:inline">{t('Main')}</span>
                </button>
              )}
            </div>
          )}
        </div>

        <div className="flex items-center gap-2 min-w-0">
          <span className="hidden sm:inline text-2xs font-mono text-fg-2 truncate">
            {t('Coverage')}{' '}
            <strong className="text-win" title={coverageTitle(coverage, t)}>{formatCoverage(coverage)}</strong>
            {coverageScope(coverage, t)}
            {coverage.gaps.length > 0 && (
              <> · {tp(coverage.gaps.length, '{n} gap', '{n} gaps')}</>
            )}
          </span>

          {coverage.gaps.length > 0 && (
            <button
              type="button"
              onClick={handleNextGap}
              className="flex items-center gap-1.5 rounded-md bg-ink/15 hover:bg-ink/25 border border-ink/35 px-2.5 py-1 text-2xs font-bold text-ink transition-colors cursor-pointer shrink-0"
              title={t('Jump to next unprepared gap in your repertoire')}
            >
              <Crosshair className="h-3.5 w-3.5" />
              <span>{t('Next line to prepare')}</span>
            </button>
          )}

          <button
            type="button"
            onClick={onToggleCollapse}
            className="p-1 rounded-md text-fg-2 hover:text-fg hover:bg-fg/10 transition-colors cursor-pointer"
            title={collapsed ? t('Expand study panel') : t('Collapse study panel')}
          >
            {collapsed ? (
              <ChevronUp className="h-4 w-4" />
            ) : (
              <ChevronDown className="h-4 w-4" />
            )}
          </button>
        </div>
      </div>

      {/* Body */}
      {!collapsed && (
        <div className="relative flex flex-col min-h-0" style={{ height: bodyHeight }}>
          {dockTab === 'graph' ? (
            <>
              <div
                ref={scrollContainerRef}
                className="flex-1 overflow-auto relative bg-canvas/60"
              >
                <div
                  className="relative"
                  style={{
                    width: graphLayout.width,
                    height: graphLayout.height,
                  }}
                >
                  {/* Subtle Alternating Vertical Ply Columns (ChessFlare Screenshot) */}
                  {Array.from({ length: graphLayout.maxCol + 1 }).map((_, colIdx) => (
                    <div
                      key={`col-${colIdx}`}
                      style={{
                        position: 'absolute',
                        left: PAD_X + colIdx * COL_W - 6,
                        top: 0,
                        width: COL_W,
                        height: '100%',
                        backgroundColor:
                          colIdx % 2 === 1 ? 'color-mix(in oklab, var(--fg) 3%, transparent)' : 'transparent',
                        borderRight: '1px solid var(--line)',
                        pointerEvents: 'none',
                      }}
                    />
                  ))}

                  {/* SVG Bezier Edge Connectors */}
                  <svg
                    width={graphLayout.width}
                    height={graphLayout.height}
                    className="absolute inset-0 pointer-events-none"
                  >
                    {graphLayout.edgesToDraw.map(({ from, to, isActive }, i) => {
                      const x1 = from.x + (from.ply === 0 ? ROOT_W : PILL_W);
                      const y1 = from.y + PILL_H / 2;
                      const x2 = to.x;
                      const y2 = to.y + PILL_H / 2;
                      const mx = (x1 + x2) / 2;
                      return (
                        <path
                          key={`edge-${i}-${to.key}`}
                          d={`M ${x1} ${y1} C ${mx} ${y1}, ${mx} ${y2}, ${x2} ${y2}`}
                          fill="none"
                          stroke={isActive ? GRAPH_EDGE_ACTIVE : GRAPH_EDGE_IDLE}
                          strokeWidth={graphEdgeWidth(isActive)}
                        />
                      );
                    })}
                  </svg>

                  {/* Horizontal Ply Move Nodes */}
                  {graphLayout.flatNodes.map((n) => {
                    if (n.ply === 0) {
                      const isRootCurrent = currentNodeId === n.nodeId;
                      return (
                        <div key={n.key} style={{ position: 'absolute', left: n.x, top: n.y, width: ROOT_W, height: PILL_H }}>
                          <GraphRootMarker current={isRootCurrent} onClick={() => onSelectGraphPath([], STARTING_FEN)} />
                        </div>
                      );
                    }

                    const isCurrent = n.nodeId === currentNodeId;
                    const isActivePath = activePathNodeIds.has(n.nodeId);

                    return (
                      <div
                        key={n.key}
                        style={{
                          position: 'absolute',
                          left: n.x,
                          top: n.y,
                          width: PILL_W,
                          height: PILL_H,
                        }}
                        className="group"
                      >
                        <GraphMovePill
                          san={n.san}
                          moveNumber={n.moveNumber}
                          isWhite={n.isWhite}
                          current={isCurrent}
                          onPath={isActivePath}
                          gap={n.isGapNode}
                          title={undefined}
                          onClick={() => onSelectGraphPath(n.edgesFromRoot, n.fen)}
                          onMouseEnter={(e) => {
                            const r = e.currentTarget.getBoundingClientRect();
                            if (hoverTimer.current) window.clearTimeout(hoverTimer.current);
                            const next = { n, x: r.right + 6, y: r.top - 4 };
                            if (Date.now() - lastHoverClosedAt.current < 250) {
                              setHover(next);
                              return;
                            }
                            hoverTimer.current = window.setTimeout(() => setHover(next), 50);
                          }}
                          onMouseLeave={() => {
                            if (hoverTimer.current) window.clearTimeout(hoverTimer.current);
                            if (hover) lastHoverClosedAt.current = Date.now();
                            setHover(null);
                          }}
                          onContextMenu={(e) => {
                            e.preventDefault();
                            if (hoverTimer.current) window.clearTimeout(hoverTimer.current);
                            setHover(null);
                            setMenu({ n, x: e.clientX, y: e.clientY });
                          }}
                        />
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Bottom Candidate Reply Quick Chips (ChessFlare `c5 | d6 | f6` bar) */}
              {bottomReplyChips.length > 0 && (
                <div className="px-3 py-1.5 border-t border-fg/[0.06] bg-surface flex items-center justify-center gap-1.5 overflow-x-auto shrink-0">
                  <Sparkles className="h-3 w-3 text-ink shrink-0" />
                  <span className="text-2xs text-fg-2 font-semibold mr-1 shrink-0">
                    {t('Try next:')}
                  </span>
                  {bottomReplyChips.map((chip) => (
                    <button
                      key={chip.san}
                      type="button"
                      onMouseEnter={() => onHoverMove?.(chip.uci)}
                      onMouseLeave={() => onHoverMove?.(null)}
                      onClick={() => {
                        onHoverMove?.(null);
                        onPlayMove(chip.san);
                      }}
                      className="inline-flex items-center gap-1 rounded-md border border-fg/15 bg-raised hover:border-ink/60 hover:bg-ink/15 px-2 py-0.5 text-2xs font-mono font-bold text-fg transition-colors cursor-pointer shrink-0"
                    >
                      <span className="h-1.5 w-1.5 rounded-xs bg-ink" />
                      <span>{chip.san}</span>
                      {chip.playRatePct > 0 && (
                        <span className="text-2xs text-fg-2 font-normal">
                          {Math.round(chip.playRatePct)}%
                        </span>
                      )}
                    </button>
                  ))}
                </div>
              )}
            </>
          ) : (
            /* READING TAB (ChessFlare 2-column `# | White | Black` PGN table) */
            <div className="flex-1 overflow-y-auto bg-canvas/60">
              {readingRows.length === 0 ? (
                <div className="h-full flex items-center justify-center text-xs text-fg-3">
                  {t('Play a move on the board or pick a line to view the reading sheet.')}
                </div>
              ) : (
                <div className="divide-y divide-fg/[0.04] text-xs font-mono">
                  <div className="grid grid-cols-[40px_1fr_1fr] bg-fg/[0.03] px-3 py-1 text-2xs font-bold text-fg-2 sticky top-0">
                    <span>#</span>
                    <span>{t('White')}</span>
                    <span>{t('Black')}</span>
                  </div>
                  {readingRows.map((row) => (
                    <div
                      key={row.moveNum}
                      className="grid grid-cols-[40px_1fr_1fr] items-center px-3 py-1 hover:bg-fg/[0.02]"
                    >
                      <span className="text-fg-3">{row.moveNum}.</span>
                      {row.white ? (
                        <div className="group flex items-center gap-1 pr-1">
                          <button
                            type="button"
                            onClick={() => onJumpToMoveIndex(row.white!.index)}
                            className={`flex-1 text-left px-2 py-0.5 rounded transition-colors cursor-pointer flex items-center gap-1.5 ${
                              currentMoveIndex === row.white.index
                                ? 'bg-ink text-on-ink font-extrabold'
                                : 'text-fg hover:bg-fg/10'
                            }`}
                          >
                            <SanMoveFigurine san={row.white.edge.san} color="white" size={12} />
                            {row.white.edge.annotation?.nag && (
                              <span className="text-ink font-bold text-2xs">
                                {row.white.edge.annotation.nag}
                              </span>
                            )}
                            {row.white.edge.annotation?.mark && (
                              <ClassificationIcon classification={row.white.edge.annotation.mark} size={13} />
                            )}
                            {row.white.edge.annotation?.comment && (
                              <span className="min-w-0 truncate text-2xs font-normal opacity-70">
                                {localizeComment(row.white.edge.annotation.comment, locale)}
                              </span>
                            )}
                          </button>
                          {onDeleteMove && (
                            <button
                              type="button"
                              onClick={() => onDeleteMove(row.white!.edge)}
                              className="opacity-0 group-hover:opacity-100 p-0.5 rounded hover:bg-loss/20 text-loss transition-opacity cursor-pointer"
                              title={t('Delete {move}', { move: row.white.edge.san })}
                            >
                              <Trash2 className="h-3 w-3" />
                            </button>
                          )}
                        </div>
                      ) : (
                        <span className="text-fg-3 px-2">...</span>
                      )}

                      {row.black ? (
                        <div className="group flex items-center gap-1 pr-1">
                          <button
                            type="button"
                            onClick={() => onJumpToMoveIndex(row.black!.index)}
                            className={`flex-1 text-left px-2 py-0.5 rounded transition-colors cursor-pointer flex items-center gap-1.5 ${
                              currentMoveIndex === row.black.index
                                ? 'bg-ink text-on-ink font-extrabold'
                                : 'text-fg hover:bg-fg/10'
                            }`}
                          >
                            <SanMoveFigurine san={row.black.edge.san} color="black" size={12} />
                            {row.black.edge.annotation?.nag && (
                              <span className="text-ink font-bold text-2xs">
                                {row.black.edge.annotation.nag}
                              </span>
                            )}
                            {row.black.edge.annotation?.mark && (
                              <ClassificationIcon classification={row.black.edge.annotation.mark} size={13} />
                            )}
                            {row.black.edge.annotation?.comment && (
                              <span className="min-w-0 truncate text-2xs font-normal opacity-70">
                                {localizeComment(row.black.edge.annotation.comment, locale)}
                              </span>
                            )}
                          </button>
                          {onDeleteMove && (
                            <button
                              type="button"
                              onClick={() => onDeleteMove(row.black!.edge)}
                              className="opacity-0 group-hover:opacity-100 p-0.5 rounded hover:bg-loss/20 text-loss transition-opacity cursor-pointer"
                              title={t('Delete {move}', { move: row.black.edge.san })}
                            >
                              <Trash2 className="h-3 w-3" />
                            </button>
                          )}
                        </div>
                      ) : (
                        <span />
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
