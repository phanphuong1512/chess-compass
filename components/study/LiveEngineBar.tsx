'use client';

import React, { useState, useRef, useEffect, useCallback } from 'react';
import { createPortal } from 'react-dom';
import {
  ChevronDown,
  Cpu,
  Loader2,
  Plus,
  ZoomIn,
  ZoomOut,
  Cloud,
} from 'lucide-react';
import ChessBoard from '@/components/study/ChessBoard';
import { SanMoveFigurine } from '@/components/icons/ChessPieceIcons';
import {
  useStockfishLive,
  formatPvMoves,
  formatScoreLabel,
  PREVIEW_BOARD_BOUNDS,
  type UseStockfishLiveReturn,
  type FormattedPvMove,
  type LiveEngineLine,
} from '@/lib/chess/useStockfishLive';

interface LiveEngineBarProps {
  fen: string;
  orientation?: 'white' | 'black';
  engine?: UseStockfishLiveReturn;
  onPlayMoves?: (moves: FormattedPvMove[]) => void;
  defaultEnabled?: boolean;
  defaultShowLines?: boolean;
  readOnly?: boolean;
  showToggle?: boolean;
  className?: string;
}

function RangeSlider({
  value,
  min,
  max,
  step = 1,
  onChange,
  ariaLabel,
}: {
  value: number;
  min: number;
  max: number;
  step?: number;
  onChange: (val: number) => void;
  ariaLabel: string;
}) {
  const pct = max > min ? ((value - min) / (max - min)) * 100 : 0;
  return (
    <div className="relative flex items-center w-full h-5">
      <div className="w-full h-1.5 rounded-full bg-white/10 overflow-hidden pointer-events-none">
        <div
          className="h-full bg-amber-400 rounded-full"
          style={{ width: `${pct}%` }}
        />
      </div>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        aria-label={ariaLabel}
        onChange={(e) => onChange(Number(e.target.value))}
        className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
      />
      <div
        className="absolute w-3.5 h-3.5 rounded-full bg-white border-2 border-amber-400 shadow-md pointer-events-none -translate-x-1/2"
        style={{ left: `${pct}%` }}
      />
    </div>
  );
}

function TogglePill({
  checked,
  onChange,
  ariaLabel,
}: {
  checked: boolean;
  onChange: (next: boolean) => void;
  ariaLabel: string;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={ariaLabel}
      onClick={(e) => {
        e.stopPropagation();
        onChange(!checked);
      }}
      className={`relative inline-flex h-5 w-9 shrink-0 items-center rounded-full border transition-colors cursor-pointer ${
        checked
          ? 'bg-amber-400 border-amber-300/60'
          : 'bg-white/10 border-white/15 hover:bg-white/15'
      }`}
    >
      <span
        className={`inline-block h-3.5 w-3.5 transform rounded-full transition-transform shadow-sm ${
          checked ? 'translate-x-4 bg-stone-950' : 'translate-x-0.5 bg-gray-400'
        }`}
      />
    </button>
  );
}

function PvMoveSequence({
  moves,
  orientation,
  previewBoardSize,
  onChangePreviewSize,
  onPlayUpTo,
  readOnly,
  expanded,
}: {
  moves: FormattedPvMove[];
  orientation: 'white' | 'black';
  previewBoardSize: number;
  onChangePreviewSize: (next: number) => void;
  onPlayUpTo?: (index: number) => void;
  readOnly: boolean;
  expanded: boolean;
}) {
  const rowRef = useRef<HTMLDivElement>(null);
  const openTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const closeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const wheelRef = useRef<{ lastAt: number; stepped: boolean }>({
    lastAt: -Infinity,
    stepped: false,
  });

  const [hoveredIdx, setHoveredIdx] = useState<number>(0);
  const [previewOpen, setPreviewOpen] = useState(false);
  const [anchorRect, setAnchorRect] = useState<DOMRect | null>(null);

  const clampedIdx = Math.min(hoveredIdx, Math.max(0, moves.length - 1));
  const activeMove = moves[clampedIdx];

  useEffect(() => {
    if (previewOpen && !activeMove) {
      setPreviewOpen(false);
    }
  }, [previewOpen, activeMove]);

  useEffect(() => {
    return () => {
      if (openTimerRef.current) clearTimeout(openTimerRef.current);
      if (closeTimerRef.current) clearTimeout(closeTimerRef.current);
    };
  }, []);

  const scheduleOpen = (idx: number) => {
    if (closeTimerRef.current) {
      clearTimeout(closeTimerRef.current);
      closeTimerRef.current = null;
    }
    setHoveredIdx(idx);
    if (rowRef.current) {
      setAnchorRect(rowRef.current.getBoundingClientRect());
    }
    if (!previewOpen && !openTimerRef.current) {
      openTimerRef.current = setTimeout(() => {
        openTimerRef.current = null;
        if (rowRef.current) {
          setAnchorRect(rowRef.current.getBoundingClientRect());
        }
        setPreviewOpen(true);
      }, 240);
    }
  };

  const scheduleClose = () => {
    if (openTimerRef.current) {
      clearTimeout(openTimerRef.current);
      openTimerRef.current = null;
    }
    if (closeTimerRef.current) clearTimeout(closeTimerRef.current);
    closeTimerRef.current = setTimeout(() => {
      closeTimerRef.current = null;
      setPreviewOpen(false);
    }, 120);
  };

  const handleWheel = useCallback(
    (e: React.WheelEvent) => {
      if (!previewOpen || moves.length === 0) return;
      if (e.ctrlKey || Math.abs(e.deltaX) > Math.abs(e.deltaY)) return;
      e.preventDefault();
      const now = e.timeStamp;
      if (now - wheelRef.current.lastAt > 60) {
        wheelRef.current.stepped = false;
      }
      wheelRef.current.lastAt = now;
      if (wheelRef.current.stepped || e.deltaY === 0) return;
      wheelRef.current.stepped = true;
      const dir = Math.sign(e.deltaY);
      setHoveredIdx((prev) =>
        Math.max(0, Math.min(moves.length - 1, Math.min(prev, moves.length - 1) + dir))
      );
    },
    [previewOpen, moves.length]
  );

  // Compute safe fixed position above or below the hovered PV row
  const popoverStyle = (() => {
    if (!anchorRect || typeof window === 'undefined') return undefined;
    const cardW = previewBoardSize + 14;
    const cardH = previewBoardSize + 44;
    const margin = 8;
    const left = Math.min(
      Math.max(margin, anchorRect.left),
      window.innerWidth - cardW - margin
    );
    const fitsAbove = anchorRect.top - cardH - margin > 0;
    const top = fitsAbove
      ? anchorRect.top - cardH - margin
      : Math.min(window.innerHeight - cardH - margin, anchorRect.bottom + margin);
    return { top, left, width: cardW };
  })();

  return (
    <>
      <div
        ref={rowRef}
        onMouseLeave={scheduleClose}
        className={`flex-1 text-xs sm:text-[13px] flex flex-wrap gap-x-1.5 gap-y-0.5 items-center leading-5 ${
          expanded ? '' : 'max-h-5 overflow-hidden'
        }`}
      >
        {moves.map((m, idx) => (
          <span
            key={`${m.uci}-${idx}`}
            onMouseEnter={() => scheduleOpen(idx)}
            onClick={
              readOnly
                ? undefined
                : (e) => {
                    e.stopPropagation();
                    setPreviewOpen(false);
                    onPlayUpTo?.(idx);
                  }
            }
            className={`inline-flex items-center whitespace-nowrap transition-colors ${
              readOnly
                ? 'text-gray-200'
                : 'cursor-pointer text-gray-200 hover:text-amber-300'
            } ${previewOpen && idx === clampedIdx ? 'text-amber-300 underline' : ''}`}
          >
            {m.movePrefix && (
              <span className="text-gray-400 mr-0.5 select-none">{m.movePrefix}</span>
            )}
            <SanMoveFigurine
              san={m.san}
              color={m.isWhiteMove ? 'white' : 'black'}
              size={13}
            />
          </span>
        ))}
      </div>

      {previewOpen &&
        activeMove &&
        popoverStyle &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            onMouseEnter={() => {
              if (closeTimerRef.current) {
                clearTimeout(closeTimerRef.current);
                closeTimerRef.current = null;
              }
            }}
            onMouseLeave={scheduleClose}
            onWheel={handleWheel}
            style={{
              position: 'fixed',
              top: popoverStyle.top,
              left: popoverStyle.left,
              width: popoverStyle.width,
              zIndex: 250,
            }}
            className="rounded-xl border border-white/15 bg-[#121724] p-1.5 shadow-2xl select-none"
          >
            <div
              className="rounded-lg overflow-hidden border border-white/10"
              style={{ width: previewBoardSize, height: previewBoardSize }}
            >
              <ChessBoard
                fen={activeMove.fen}
                orientation={orientation}
                interactive={false}
                showCoordinates={false}
                lastMove={activeMove.lastMove}
              />
            </div>
            <div className="flex items-center justify-between gap-2 pt-1.5 px-1 text-xs">
              <span className="text-gray-300 font-medium flex items-center gap-1 whitespace-nowrap">
                {activeMove.movePrefix && (
                  <span className="text-gray-500">{activeMove.movePrefix}</span>
                )}
                <SanMoveFigurine
                  san={activeMove.san}
                  color={activeMove.isWhiteMove ? 'white' : 'black'}
                  size={13}
                />
              </span>
              <div className="flex items-center gap-0.5">
                <button
                  type="button"
                  disabled={previewBoardSize <= PREVIEW_BOARD_BOUNDS.min}
                  onClick={() =>
                    onChangePreviewSize(
                      Math.max(
                        PREVIEW_BOARD_BOUNDS.min,
                        previewBoardSize - PREVIEW_BOARD_BOUNDS.step
                      )
                    )
                  }
                  className="p-1 rounded text-gray-400 hover:text-white hover:bg-white/10 disabled:opacity-30 cursor-pointer"
                  title="Decrease preview board size"
                >
                  <ZoomOut className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  disabled={previewBoardSize >= PREVIEW_BOARD_BOUNDS.max}
                  onClick={() =>
                    onChangePreviewSize(
                      Math.min(
                        PREVIEW_BOARD_BOUNDS.max,
                        previewBoardSize + PREVIEW_BOARD_BOUNDS.step
                      )
                    )
                  }
                  className="p-1 rounded text-gray-400 hover:text-white hover:bg-white/10 disabled:opacity-30 cursor-pointer"
                  title="Increase preview board size"
                >
                  <ZoomIn className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          </div>,
          document.body
        )}
    </>
  );
}

function getScoreTone(line: LiveEngineLine | null): string {
  if (!line) return 'text-gray-400';
  if (line.mate !== null && line.mate !== 0) {
    return line.mate > 0 ? 'text-emerald-400' : 'text-rose-400';
  }
  if (line.scoreCp >= 50) return 'text-emerald-400';
  if (line.scoreCp <= -50) return 'text-rose-400';
  return 'text-gray-200';
}

export default function LiveEngineBar({
  fen,
  orientation = 'white',
  engine: externalEngine,
  onPlayMoves,
  defaultEnabled = true,
  defaultShowLines = false,
  readOnly = false,
  showToggle = true,
  className = '',
}: LiveEngineBarProps) {
  const internalEngine = useStockfishLive(fen, {
    active: externalEngine === undefined,
    defaultEnabled,
  });
  const engine = externalEngine ?? internalEngine;

  const {
    settings,
    updateSettings,
    isReady,
    isAnalyzing,
    isInfinite,
    error,
    lines,
    topLine,
    source,
    goInfinite,
  } = engine;

  const [showLines, setShowLines] = useState(defaultShowLines);
  const [expandedRows, setExpandedRows] = useState<Set<number>>(new Set());
  const [settingsOpen, setSettingsOpen] = useState(false);

  const settingsBtnRef = useRef<HTMLButtonElement>(null);
  const popoverRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!settingsOpen) return;
    const onMouseDown = (e: MouseEvent) => {
      const t = e.target as Node;
      if (
        popoverRef.current?.contains(t) ||
        settingsBtnRef.current?.contains(t)
      ) {
        return;
      }
      setSettingsOpen(false);
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setSettingsOpen(false);
    };
    document.addEventListener('mousedown', onMouseDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onMouseDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [settingsOpen]);

  const toggleRowExpanded = (idx: number) => {
    setExpandedRows((prev) => {
      const next = new Set(prev);
      if (next.has(idx)) next.delete(idx);
      else next.add(idx);
      return next;
    });
  };

  const slots = Array.from(
    { length: settings.multiPv },
    (_, i) => lines[i] ?? null
  );
  const scoreText = settings.enabled ? formatScoreLabel(topLine) : '-';
  const isCloud = source === 'cloud-94mb';

  return (
    <div
      className={`relative flex flex-col rounded-xl border border-white/10 bg-[#141A26] text-white shadow-sm ${className}`}
    >
      {/* Compact Header Row (Lichess + ChessAtlas SF 19 NNUE style) */}
      <div className="flex items-center gap-1.5 px-2.5 py-2 bg-[#1A2130] rounded-t-xl">
        {showToggle && (
          <TogglePill
            checked={settings.enabled}
            onChange={(next) => updateSettings({ enabled: next })}
            ariaLabel="Toggle Stockfish 19 NNUE engine"
          />
        )}

        <span
          className={`text-base sm:text-lg font-extrabold tabular-nums min-w-[2.6rem] shrink-0 ${
            settings.enabled ? getScoreTone(topLine) : 'text-gray-500'
          }`}
        >
          {scoreText}
        </span>

        {/* Identity & Live Depth Telemetry (min-w-0 overflow-hidden guarantees zero overlap with right icons) */}
        <div className="flex items-center gap-1 text-xs text-gray-400 flex-1 min-w-0 overflow-hidden">
          <span className="font-bold text-gray-100 whitespace-nowrap shrink-0">SF 19</span>
          {isCloud && settings.enabled ? (
            <>
              <span className="hidden 2xl:inline text-[11px] text-gray-400 whitespace-nowrap shrink-0">
                94MB
              </span>
              <span className="font-semibold text-emerald-400 whitespace-nowrap shrink-0">
                NNUE
              </span>
            </>
          ) : (
            <span className="font-semibold text-amber-400 whitespace-nowrap shrink-0">
              NNUE
            </span>
          )}

          {settings.enabled && isAnalyzing && (
            <Loader2 className="h-3 w-3 animate-spin text-amber-400 shrink-0" />
          )}

          {settings.enabled && topLine && (
            <span className="text-gray-300 font-mono text-[11px] flex items-center gap-0.5 whitespace-nowrap shrink-0">
              d{topLine.depth}
              {isInfinite && (
                <span className="text-amber-400 text-[11px] leading-none">∞</span>
              )}
            </span>
          )}

          {settings.enabled && isCloud && topLine && (
            <span
              className="inline-flex items-center gap-0.5 rounded bg-emerald-500/15 border border-emerald-500/35 px-1 py-0.2 text-[9px] font-extrabold uppercase tracking-wider text-emerald-300 shrink-0 whitespace-nowrap"
              title="Lichess Cloud Stockfish 19 94MB NNUE"
            >
              <Cloud className="h-2.5 w-2.5 shrink-0" />
              <span>CLOUD</span>
            </span>
          )}
        </div>

        {/* Right Controls Cluster: [+ Infinite] [Settings] [Lines/Hide] */}
        <div className="flex items-center gap-0.5 shrink-0">
          {settings.enabled && topLine && !isInfinite && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                goInfinite();
              }}
              className="h-6 w-6 flex items-center justify-center rounded-md hover:bg-white/10 text-gray-400 hover:text-white transition-colors shrink-0 cursor-pointer"
              title="Extend analysis to infinite depth"
              aria-label="Go infinite"
            >
              <Plus className="h-3.5 w-3.5" />
            </button>
          )}

          {/* Engine Settings Button & Popover */}
          <div className="relative shrink-0">
            <button
              ref={settingsBtnRef}
              type="button"
              onClick={() => setSettingsOpen((o) => !o)}
              className={`h-6 w-6 flex items-center justify-center rounded-md transition-colors cursor-pointer ${
                settingsOpen
                  ? 'bg-white/15 text-amber-300'
                  : 'text-gray-400 hover:text-white hover:bg-white/10'
              }`}
              title="Engine settings"
              aria-label="Engine settings"
            >
              <Cpu className="h-3.5 w-3.5" />
            </button>

            {settingsOpen && (
              <div
                ref={popoverRef}
                className="absolute right-0 top-full mt-2 w-72 p-4 rounded-xl border border-white/15 bg-[#19202F] shadow-2xl z-50 space-y-4"
              >
                <p className="text-[11px] font-bold uppercase tracking-wider text-gray-400">
                  ENGINE SETTINGS
                </p>

                {/* Depth */}
                <div className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium text-gray-200">Depth</span>
                    <span className="tabular-nums text-gray-400 font-mono">
                      {settings.depth}
                    </span>
                  </div>
                  <RangeSlider
                    min={10}
                    max={30}
                    step={1}
                    value={settings.depth}
                    onChange={(depth) => updateSettings({ depth })}
                    ariaLabel="Engine depth"
                  />
                </div>

                {/* Lines */}
                <div className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium text-gray-200">Lines</span>
                    <span className="tabular-nums text-gray-400 font-mono">
                      {settings.multiPv} / 5
                    </span>
                  </div>
                  <RangeSlider
                    min={1}
                    max={5}
                    step={1}
                    value={settings.multiPv}
                    onChange={(multiPv) => updateSettings({ multiPv })}
                    ariaLabel="Engine MultiPV lines"
                  />
                </div>

                {/* Best-move arrows */}
                <label className="flex items-center justify-between text-xs cursor-pointer">
                  <span className="font-medium text-gray-200">
                    Best-move arrows on the board
                  </span>
                  <TogglePill
                    checked={settings.showArrows}
                    onChange={(showArrows) => updateSettings({ showArrows })}
                    ariaLabel="Best-move arrows on the board"
                  />
                </label>

                {/* Cloud 94MB NNUE toggle */}
                <label className="flex items-center justify-between text-xs cursor-pointer">
                  <span className="font-medium text-gray-200">
                    Lichess 94MB Cloud NNUE
                  </span>
                  <TogglePill
                    checked={settings.useCloud94Mb}
                    onChange={(useCloud94Mb) => updateSettings({ useCloud94Mb })}
                    ariaLabel="Use Lichess 94MB Cloud NNUE"
                  />
                </label>

                {/* Preview board size */}
                <div className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium text-gray-200">
                      Preview board size
                    </span>
                    <span className="tabular-nums text-gray-400 font-mono">
                      {settings.previewBoardSize}px
                    </span>
                  </div>
                  <RangeSlider
                    min={PREVIEW_BOARD_BOUNDS.min}
                    max={PREVIEW_BOARD_BOUNDS.max}
                    step={PREVIEW_BOARD_BOUNDS.step}
                    value={settings.previewBoardSize}
                    onChange={(previewBoardSize) =>
                      updateSettings({ previewBoardSize })
                    }
                    ariaLabel="Preview board size"
                  />
                </div>

                <p className="text-[11px] text-gray-400 leading-relaxed">
                  Depth bounds the analysis; click + to extend to infinite.
                  Changing the number of lines restarts the engine.
                </p>
              </div>
            )}
          </div>

          {/* Collapsible Lines / Hide Toggle */}
          <button
            type="button"
            onClick={() => setShowLines((v) => !v)}
            disabled={!settings.enabled}
            className={`text-xs text-gray-300 hover:text-white flex items-center gap-1 transition-colors px-1.5 py-1 rounded-md hover:bg-white/10 shrink-0 cursor-pointer ${
              !settings.enabled ? 'invisible pointer-events-none' : ''
            }`}
          >
            <ChevronDown
              className={`h-3.5 w-3.5 transition-transform ${
                showLines ? 'rotate-180' : ''
              }`}
            />
            <span>{showLines ? 'Hide' : 'Lines'}</span>
          </button>
        </div>
      </div>

      {/* Collapsible MultiPV Body */}
      {error ? (
        <div className="px-3 py-2 text-xs text-rose-400 border-t border-white/[0.08]">
          {error}
        </div>
      ) : settings.enabled ? (
        isReady ? (
          showLines ? (
            <div className="border-t border-white/[0.08] max-h-48 overflow-y-auto divide-y divide-white/[0.06] rounded-b-xl">
              {slots.map((line, idx) => {
                if (!line) {
                  return (
                    <div
                      key={`skeleton-${idx}`}
                      className="flex items-center gap-2 px-3 py-1.5"
                      aria-hidden="true"
                    >
                      <span className="w-11 shrink-0 text-xs font-semibold tabular-nums text-gray-500">
                        -
                      </span>
                      <span className="h-4 flex-1 rounded bg-white/[0.04] animate-pulse" />
                    </div>
                  );
                }

                const isExpanded = expandedRows.has(idx);
                const formatted = formatPvMoves(
                  fen,
                  line.pv,
                  isExpanded ? 20 : 10
                );

                return (
                  <div
                    key={`pv-${line.multipv}`}
                    className="flex items-start gap-2 px-3 py-1.5 hover:bg-white/[0.03] transition-colors"
                  >
                    <span
                      className={`text-xs sm:text-[13px] font-bold tabular-nums w-11 shrink-0 leading-5 ${getScoreTone(
                        line
                      )}`}
                    >
                      {formatScoreLabel(line)}
                    </span>

                    {formatted.length > 0 ? (
                      <PvMoveSequence
                        moves={formatted}
                        orientation={orientation}
                        previewBoardSize={settings.previewBoardSize}
                        onChangePreviewSize={(next) =>
                          updateSettings({ previewBoardSize: next })
                        }
                        onPlayUpTo={(moveIdx) => {
                          if (!readOnly && onPlayMoves) {
                            onPlayMoves(formatted.slice(0, moveIdx + 1));
                          }
                        }}
                        readOnly={readOnly}
                        expanded={isExpanded}
                      />
                    ) : (
                      <span className="flex-1 text-xs text-gray-500 leading-5">
                        {isAnalyzing ? 'Calculating...' : 'Terminal position'}
                      </span>
                    )}

                    <button
                      type="button"
                      onClick={() => toggleRowExpanded(idx)}
                      className="shrink-0 p-0.5 rounded hover:bg-white/10 text-gray-500 hover:text-gray-200 transition-colors cursor-pointer"
                      aria-label={isExpanded ? 'Collapse line' : 'Expand line'}
                    >
                      <ChevronDown
                        className={`h-3.5 w-3.5 transition-transform ${
                          isExpanded ? 'rotate-180' : ''
                        }`}
                      />
                    </button>
                  </div>
                );
              })}
            </div>
          ) : null
        ) : (
          <div className="px-3 py-2 text-xs text-gray-400 flex items-center gap-2 border-t border-white/[0.08]">
            <Loader2 className="h-3 w-3 animate-spin text-amber-400" />
            <span>Loading Stockfish 19 NNUE...</span>
          </div>
        )
      ) : null}
    </div>
  );
}
