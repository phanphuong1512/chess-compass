'use client';

import { useI18n } from '@/components/i18n/I18nProvider';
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
  ChevronLeft,
  ChevronRight,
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
      <div className="w-full h-1.5 rounded-full bg-fg/10 overflow-hidden pointer-events-none">
        <div
          className="h-full bg-ink rounded-full"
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
        className="absolute w-3.5 h-3.5 rounded-full bg-raised border-2 border-ink pointer-events-none -translate-x-1/2"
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
          ? 'bg-ink border-ink/60'
          : 'bg-fg/10 border-fg/15 hover:bg-fg/15'
      }`}
    >
      <span
        className={`inline-block h-3.5 w-3.5 transform rounded-full transition-transform ${
          checked ? 'translate-x-4 bg-canvas' : 'translate-x-0.5 bg-fg-3'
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
  const { t } = useI18n();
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
        className={`flex-1 text-xs sm:text-sm flex flex-wrap gap-x-1.5 gap-y-0.5 items-center leading-5 ${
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
                ? 'text-fg'
                : 'cursor-pointer text-fg hover:text-ink'
            } ${previewOpen && idx === clampedIdx ? 'text-ink underline' : ''}`}
          >
            {m.movePrefix && (
              <span className="text-fg-2 mr-0.5 select-none">{m.movePrefix}</span>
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
            className="rounded-xl border border-fg/15 bg-surface p-1.5 shadow-2xl select-none"
          >
            <div
              style={{ width: previewBoardSize, height: previewBoardSize }}
            >
              <ChessBoard
                resizable={false}
                fen={activeMove.fen}
                orientation={orientation}
                interactive={false}
                showCoordinates={false}
                lastMove={activeMove.lastMove}
              />
            </div>
            <div className="flex items-center justify-between gap-2 pt-1.5 px-1 text-xs">
              <span className="text-fg font-medium flex items-center gap-1 whitespace-nowrap">
                {activeMove.movePrefix && (
                  <span className="text-fg-3">{activeMove.movePrefix}</span>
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
                  disabled={clampedIdx <= 0}
                  onClick={() => setHoveredIdx(Math.max(0, clampedIdx - 1))}
                  className="p-1.5 rounded text-fg-2 hover:text-fg hover:bg-fg/10 disabled:opacity-30 cursor-pointer"
                  title={t('Previous move')}
                  aria-label={t('Previous move')}
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  disabled={clampedIdx >= moves.length - 1}
                  onClick={() => setHoveredIdx(Math.min(moves.length - 1, clampedIdx + 1))}
                  className="p-1.5 rounded text-fg-2 hover:text-fg hover:bg-fg/10 disabled:opacity-30 cursor-pointer"
                  title={t('Next move')}
                  aria-label={t('Next move')}
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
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
                  className="p-1 rounded text-fg-2 hover:text-fg hover:bg-fg/10 disabled:opacity-30 cursor-pointer"
                  title={t('Decrease preview board size')}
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
                  className="p-1 rounded text-fg-2 hover:text-fg hover:bg-fg/10 disabled:opacity-30 cursor-pointer"
                  title={t('Increase preview board size')}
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
  if (!line) return 'text-fg-2';
  if (line.mate !== null && line.mate !== 0) {
    return line.mate > 0 ? 'text-win' : 'text-loss';
  }
  if (line.scoreCp >= 50) return 'text-win';
  if (line.scoreCp <= -50) return 'text-loss';
  return 'text-fg';
}

export default function LiveEngineBar({
  fen,
  orientation = 'white',
  engine: externalEngine,
  onPlayMoves,
  defaultEnabled = false,
  defaultShowLines = false,
  readOnly = false,
  showToggle = true,
  className = '',
}: LiveEngineBarProps) {
  const { t } = useI18n();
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
      className={`relative flex flex-col rounded-xl border border-fg/10 bg-surface text-fg ${className}`}
    >
      {/* Header row: engine toggle, depth and evaluation */}
      <div className="flex items-center gap-1.5 px-2.5 py-2 bg-raised rounded-t-xl">
        {showToggle && (
          <TogglePill
            checked={settings.enabled}
            onChange={(next) => updateSettings({ enabled: next })}
            ariaLabel="Toggle Stockfish 19 NNUE engine"
          />
        )}

        <span
          className={`text-base sm:text-lg font-extrabold tabular-nums min-w-[2.6rem] shrink-0 ${
            settings.enabled ? getScoreTone(topLine) : 'text-fg-3'
          }`}
        >
          {scoreText}
        </span>

        {/* Identity & Live Depth Telemetry (min-w-0 overflow-hidden guarantees zero overlap with right icons) */}
        <div className="flex items-center gap-1 text-xs text-fg-2 flex-1 min-w-0 overflow-hidden">
          {isCloud && settings.enabled ? (
            <span className="font-bold text-fg whitespace-nowrap shrink-0">Lichess</span>
          ) : (
            <span className="font-bold text-fg whitespace-nowrap shrink-0">SF 19</span>
          )}

          {settings.enabled && isAnalyzing && (
            <Loader2 className="h-3 w-3 animate-spin text-ink shrink-0" />
          )}

          {settings.enabled && topLine && (
            <span className="text-fg font-mono text-2xs flex items-center gap-0.5 whitespace-nowrap shrink-0">
              d{topLine.depth}
              {isInfinite && (
                <span className="text-ink text-2xs leading-none">∞</span>
              )}
            </span>
          )}

          {settings.enabled && isCloud && topLine && (
            <span
              className="inline-flex items-center gap-0.5 rounded bg-win/15 border border-win/35 px-1 py-0.2 text-2xs font-extrabold text-win shrink-0 whitespace-nowrap"
              title={t('Evaluation from the Lichess cloud database')}
            >
              <Cloud className="h-2.5 w-2.5 shrink-0" />
              <span>{t('Cloud')}</span>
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
              className="h-6 w-6 flex items-center justify-center rounded-md hover:bg-fg/10 text-fg-2 hover:text-fg transition-colors shrink-0 cursor-pointer"
              title={t('Extend analysis to infinite depth')}
              aria-label={t('Go infinite')}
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
                  ? 'bg-fg/15 text-ink'
                  : 'text-fg-2 hover:text-fg hover:bg-fg/10'
              }`}
              title={t('Engine settings')}
              aria-label={t('Engine settings')}
            >
              <Cpu className="h-3.5 w-3.5" />
            </button>

            {settingsOpen && (
              <div
                ref={popoverRef}
                className="absolute right-0 top-full mt-2 w-72 p-4 rounded-xl border border-fg/15 bg-raised shadow-2xl z-50 space-y-4"
              >
                <p className="text-2xs font-bold text-fg-2">
                  {t('Engine settings').toUpperCase()}
                </p>

                {/* Depth */}
                <div className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium text-fg">{t('Depth')}</span>
                    <span className="tabular-nums text-fg-2 font-mono">
                      {settings.depth}
                    </span>
                  </div>
                  <RangeSlider
                    min={10}
                    max={30}
                    step={1}
                    value={settings.depth}
                    onChange={(depth) => updateSettings({ depth })}
                    ariaLabel={t('Engine depth')}
                  />
                </div>

                {/* Lines */}
                <div className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium text-fg">{t('Lines')}</span>
                    <span className="tabular-nums text-fg-2 font-mono">
                      {settings.multiPv} / 5
                    </span>
                  </div>
                  <RangeSlider
                    min={1}
                    max={5}
                    step={1}
                    value={settings.multiPv}
                    onChange={(multiPv) => updateSettings({ multiPv })}
                    ariaLabel={t('Engine lines')}
                  />
                </div>

                {/* Best-move arrows */}
                <label className="flex items-center justify-between text-xs cursor-pointer">
                  <span className="font-medium text-fg">
                    {t('Best-move arrows on the board')}
                  </span>
                  <TogglePill
                    checked={settings.showArrows}
                    onChange={(showArrows) => updateSettings({ showArrows })}
                    ariaLabel={t('Best-move arrows on the board')}
                  />
                </label>

                {/* Lichess cloud eval toggle */}
                <label className="flex items-center justify-between text-xs cursor-pointer">
                  <span className="font-medium text-fg">
                    {t('Use Lichess cloud evaluations')}
                  </span>
                  <TogglePill
                    checked={settings.useCloud94Mb}
                    onChange={(useCloud94Mb) => updateSettings({ useCloud94Mb })}
                    ariaLabel={t('Use Lichess cloud evaluations')}
                  />
                </label>

                {/* Preview board size */}
                <div className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium text-fg">
                      {t('Preview board size')}
                    </span>
                    <span className="tabular-nums text-fg-2 font-mono">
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
                    ariaLabel={t('Preview board size')}
                  />
                </div>

                <p className="text-2xs text-fg-2 leading-relaxed">
                  {t('Depth bounds the analysis; click + to keep searching without a limit. Changing the number of lines restarts the engine.')}
                </p>
              </div>
            )}
          </div>

          {/* Collapsible Lines / Hide Toggle */}
          <button
            type="button"
            onClick={() => setShowLines((v) => !v)}
            disabled={!settings.enabled}
            className={`text-xs text-fg hover:text-fg flex items-center gap-1 transition-colors px-1.5 py-1 rounded-md hover:bg-fg/10 shrink-0 cursor-pointer ${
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
        <div className="px-3 py-2 text-xs text-loss border-t border-fg/[0.08]">
          {t(error)}
        </div>
      ) : settings.enabled ? (
        isReady ? (
          showLines ? (
            <div className="border-t border-fg/[0.08] max-h-48 overflow-y-auto divide-y divide-fg/[0.06] rounded-b-xl">
              {slots.map((line, idx) => {
                if (!line) {
                  return (
                    <div
                      key={`skeleton-${idx}`}
                      className="flex items-center gap-2 px-3 py-1.5"
                      aria-hidden="true"
                    >
                      <span className="w-11 shrink-0 text-xs font-semibold tabular-nums text-fg-3">
                        -
                      </span>
                      <span className="h-4 flex-1 rounded bg-fg/[0.04] animate-pulse" />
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
                    className="flex items-start gap-2 px-3 py-1.5 hover:bg-fg/[0.03] transition-colors"
                  >
                    <span
                      className={`text-xs sm:text-sm font-bold tabular-nums w-11 shrink-0 leading-5 ${getScoreTone(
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
                      <span className="flex-1 text-xs text-fg-3 leading-5">
                        {isAnalyzing ? t('Calculating…') : t('Game over in this position')}
                      </span>
                    )}

                    <button
                      type="button"
                      onClick={() => toggleRowExpanded(idx)}
                      className="shrink-0 p-0.5 rounded hover:bg-fg/10 text-fg-3 hover:text-fg transition-colors cursor-pointer"
                      aria-label={isExpanded ? t('Collapse line') : t('Expand line')}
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
          <div className="px-3 py-2 text-xs text-fg-2 flex items-center gap-2 border-t border-fg/[0.08]">
            <Loader2 className="h-3 w-3 animate-spin text-ink" />
            <span>{t('Loading Stockfish 19…')}</span>
          </div>
        )
      ) : null}
    </div>
  );
}
