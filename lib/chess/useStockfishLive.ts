'use client';

import { tk } from '@/lib/i18n';
import { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import { Chess, type Square } from 'chess.js';
import { fetchCloudEval } from '@/lib/api/lichess';
import {
  getStockfishScriptPath,
  isMultiThreadWasmSupported,
  type EngineTopLine,
  type PositionEngineEval,
} from '@/lib/chess/stockfish';
import type { EngineScore, LichessCloudEval } from '@/types/chess';

export interface LiveEngineSettings {
  enabled: boolean;
  depth: number; // 10..30
  multiPv: number; // 1..5
  showArrows: boolean;
  previewBoardSize: number; // 160..320
  useCloud94Mb: boolean;
}

export const DEFAULT_LIVE_ENGINE_SETTINGS: LiveEngineSettings = {
  enabled: true,
  depth: 22,
  multiPv: 3,
  showArrows: true,
  previewBoardSize: 240,
  useCloud94Mb: true,
};

export const PREVIEW_BOARD_BOUNDS = {
  min: 160,
  max: 320,
  step: 20,
};

const SETTINGS_STORAGE_KEY = 'cc_live_engine_settings';
const SETTINGS_SYNC_EVENT = 'cc-engine-settings-sync';

export interface FormattedPvMove {
  san: string;
  uci: string;
  movePrefix: string;
  isWhiteMove: boolean;
  fen: string;
  fromFen: string;
  lastMove: { from: string; to: string };
}

export interface LiveEngineLine {
  multipv: number;
  depth: number;
  scoreCp: number; // White's perspective (+ = White advantage, - = Black advantage)
  cp: number | null; // White's perspective (null on mate)
  mate: number | null; // White's perspective (+ = White mates, - = Black mates)
  pv: string[]; // UCI moves
  fen: string; // Root FEN this line evaluates
  source: 'local-nnue' | 'cloud-94mb';
  nps?: number;
}

function mateToSortCp(mateInMoves: number): number {
  if (mateInMoves === 0) return 0;
  const sign = mateInMoves > 0 ? 1 : -1;
  return sign * (30000 - Math.min(20, Math.abs(mateInMoves)) * 100);
}

/**
 * Formats a score from White's perspective matching Lichess & ChessAtlas (+0.3, -1.4, 0.0, +M4, -M2).
 */
export function formatScoreLabel(
  line: Pick<LiveEngineLine, 'cp' | 'mate' | 'scoreCp'> | null | undefined
): string {
  if (!line) return '0.0';
  if (line.mate !== null && line.mate !== undefined) {
    if (line.mate === 0) return '#0';
    return `${line.mate > 0 ? '+' : '-'}M${Math.abs(line.mate)}`;
  }
  const cp = line.cp ?? line.scoreCp ?? 0;
  const pawns = cp / 100;
  if (Math.abs(pawns) < 0.05) return '0.0';
  return `${pawns > 0 ? '+' : ''}${pawns.toFixed(1)}`;
}

/**
 * Converts a UCI PV move array from a starting FEN into SAN moves with move numbers & after-FENs.
 */
export function formatPvMoves(
  fen: string,
  pvUci: string[],
  maxPlies = 10
): FormattedPvMove[] {
  if (!fen || !pvUci || pvUci.length === 0) return [];
  try {
    const chess = new Chess(fen);
    const out: FormattedPvMove[] = [];

    for (let i = 0; i < Math.min(pvUci.length, maxPlies); i++) {
      const uci = pvUci[i];
      if (!uci || uci.length < 4) break;

      const from = uci.slice(0, 2) as Square;
      const to = uci.slice(2, 4) as Square;
      const promotion = (uci[4] as 'q' | 'r' | 'b' | 'n' | undefined) || undefined;

      const fromFen = chess.fen();
      const isWhiteMove = chess.turn() === 'w';
      const moveNumber = chess.moveNumber();

      const move = chess.move({ from, to, promotion });
      if (!move) break;

      let movePrefix = '';
      if (isWhiteMove) {
        movePrefix = `${moveNumber}. `;
      } else if (i === 0) {
        movePrefix = `${moveNumber}... `;
      }

      out.push({
        san: move.san,
        uci,
        movePrefix,
        isWhiteMove,
        fen: chess.fen(),
        fromFen,
        lastMove: { from, to },
      });
    }

    return out;
  } catch {
    return [];
  }
}

// Shared module cache for Lichess cloud eval responses to avoid duplicate HTTP requests
const cloudEvalCache = new Map<string, LichessCloudEval | null>();

function buildCloudLines(
  fen: string,
  cloud: LichessCloudEval
): LiveEngineLine[] {
  if (!cloud.pvs || cloud.pvs.length === 0) return [];
  return cloud.pvs.map((pv, idx) => {
    const pvMoves = pv.moves ? pv.moves.trim().split(/\s+/).filter(Boolean) : [];
    const mate = pv.mate ?? null;
    const cp = mate !== null ? null : pv.cp ?? 0;
    const scoreCp = mate !== null ? mateToSortCp(mate) : cp ?? 0;
    return {
      multipv: idx + 1,
      depth: cloud.depth,
      scoreCp,
      cp,
      mate,
      pv: pvMoves,
      fen,
      source: 'cloud-94mb',
    };
  });
}

function readStoredSettings(): LiveEngineSettings {
  if (typeof window === 'undefined') return DEFAULT_LIVE_ENGINE_SETTINGS;
  try {
    const raw = localStorage.getItem(SETTINGS_STORAGE_KEY);
    if (!raw) {
      const isMobileViewport = typeof window.innerWidth === 'number' && window.innerWidth < 768;
      return isMobileViewport
        ? { ...DEFAULT_LIVE_ENGINE_SETTINGS, enabled: false }
        : DEFAULT_LIVE_ENGINE_SETTINGS;
    }
    const parsed = JSON.parse(raw) as Partial<LiveEngineSettings>;
    return {
      enabled:
        typeof parsed.enabled === 'boolean'
          ? parsed.enabled
          : DEFAULT_LIVE_ENGINE_SETTINGS.enabled,
      depth:
        typeof parsed.depth === 'number'
          ? Math.min(30, Math.max(10, Math.round(parsed.depth)))
          : DEFAULT_LIVE_ENGINE_SETTINGS.depth,
      multiPv:
        typeof parsed.multiPv === 'number'
          ? Math.min(5, Math.max(1, Math.round(parsed.multiPv)))
          : DEFAULT_LIVE_ENGINE_SETTINGS.multiPv,
      showArrows:
        typeof parsed.showArrows === 'boolean'
          ? parsed.showArrows
          : DEFAULT_LIVE_ENGINE_SETTINGS.showArrows,
      previewBoardSize:
        typeof parsed.previewBoardSize === 'number'
          ? Math.min(
              PREVIEW_BOARD_BOUNDS.max,
              Math.max(PREVIEW_BOARD_BOUNDS.min, parsed.previewBoardSize)
            )
          : DEFAULT_LIVE_ENGINE_SETTINGS.previewBoardSize,
      useCloud94Mb:
        typeof parsed.useCloud94Mb === 'boolean'
          ? parsed.useCloud94Mb
          : DEFAULT_LIVE_ENGINE_SETTINGS.useCloud94Mb,
    };
  } catch {
    return DEFAULT_LIVE_ENGINE_SETTINGS;
  }
}

export interface UseStockfishLiveOptions {
  active?: boolean;
  defaultEnabled?: boolean;
  forceUseCloud?: boolean;
}

export interface UseStockfishLiveReturn {
  settings: LiveEngineSettings;
  updateSettings: (patch: Partial<LiveEngineSettings>) => void;
  isReady: boolean;
  isAnalyzing: boolean;
  isInfinite: boolean;
  error: string | null;
  lines: LiveEngineLine[];
  topLine: LiveEngineLine | null;
  source: 'local-nnue' | 'cloud-94mb';
  engineScore: EngineScore | null;
  positionEval: PositionEngineEval | null;
  bestMoveArrows: Array<{ from: string; to: string; color: string }>;
  goInfinite: () => void;
  stop: () => void;
}

export function useStockfishLive(
  fen: string,
  optionsOrActive: boolean | UseStockfishLiveOptions = true
): UseStockfishLiveReturn {
  const options: UseStockfishLiveOptions =
    typeof optionsOrActive === 'boolean'
      ? { active: optionsOrActive }
      : optionsOrActive;

  const active = options.active ?? true;

  // Initialize with SSR-safe deterministic defaults; hydrate localStorage after mount
  const [settings, setSettings] = useState<LiveEngineSettings>(() => ({
    ...DEFAULT_LIVE_ENGINE_SETTINGS,
    ...(options.defaultEnabled !== undefined ? { enabled: options.defaultEnabled } : {}),
  }));
  const [settingsHydrated, setSettingsHydrated] = useState(false);

  const [isReady, setIsReady] = useState(false);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [isInfinite, setIsInfinite] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [localLines, setLocalLines] = useState<LiveEngineLine[]>([]);
  const [cloudLines, setCloudLines] = useState<LiveEngineLine[]>([]);

  // Hydrate persisted settings and listen for cross-component updates
  useEffect(() => {
    const stored = readStoredSettings();
    setSettings(stored);
    setSettingsHydrated(true);

    const handleSync = () => {
      setSettings(readStoredSettings());
    };
    window.addEventListener(SETTINGS_SYNC_EVENT, handleSync);
    window.addEventListener('storage', handleSync);
    return () => {
      window.removeEventListener(SETTINGS_SYNC_EVENT, handleSync);
      window.removeEventListener('storage', handleSync);
    };
  }, []);

  const updateSettings = useCallback((patch: Partial<LiveEngineSettings>) => {
    setSettings((prev) => {
      const next: LiveEngineSettings = {
        ...prev,
        ...patch,
      };
      if (typeof window !== 'undefined') {
        try {
          localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(next));
          window.dispatchEvent(new Event(SETTINGS_SYNC_EVENT));
        } catch {}
      }
      return next;
    });
  }, []);

  // Worker & non-blocking search refs
  const workerRef = useRef<Worker | null>(null);
  const workerReadyRef = useRef(false);
  const workerMultiPvRef = useRef<number>(settings.multiPv);
  const isSearchingRef = useRef(false);

  const activeSearchRef = useRef<{
    fen: string;
    turn: 'w' | 'b';
    stopRequested: boolean;
    isInfinite: boolean;
  } | null>(null);

  const pendingSearchRef = useRef<{
    fen: string;
    depth: number;
    multiPv: number;
    isInfinite: boolean;
  } | null>(null);

  const pvBufferRef = useRef<Map<number, LiveEngineLine>>(new Map());
  const flushTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const currentFenRef = useRef(fen);
  const targetDepthRef = useRef(settings.depth);
  const targetMultiPvRef = useRef(settings.multiPv);
  const cloudSatisfiedFenRef = useRef<string | null>(null);

  currentFenRef.current = fen;
  targetDepthRef.current = settings.depth;
  targetMultiPvRef.current = settings.multiPv;

  const flushPvBuffer = useCallback((immediate = false) => {
    const commit = () => {
      flushTimerRef.current = null;
      const arr = Array.from(pvBufferRef.current.values()).sort(
        (a, b) => a.multipv - b.multipv
      );
      setLocalLines(arr);
    };

    if (immediate) {
      if (flushTimerRef.current) {
        clearTimeout(flushTimerRef.current);
        flushTimerRef.current = null;
      }
      commit();
      return;
    }

    if (!flushTimerRef.current) {
      flushTimerRef.current = setTimeout(commit, 65);
    }
  }, []);

  const dispatchSearchToWorker = useCallback(
    (searchFen: string, depth: number, multiPv: number, infinite: boolean) => {
      const worker = workerRef.current;
      if (!worker || !workerReadyRef.current) return;

      let turn: 'w' | 'b' = 'w';
      try {
        const board = new Chess(searchFen);
        turn = board.turn();
        if (board.isCheckmate()) {
          const whiteMateCp = turn === 'w' ? -30000 : 30000;
          pvBufferRef.current.clear();
          pvBufferRef.current.set(1, {
            multipv: 1,
            depth: 99,
            scoreCp: whiteMateCp,
            cp: null,
            mate: 0,
            pv: [],
            fen: searchFen,
            source: 'local-nnue',
          });
          flushPvBuffer(true);
          setIsAnalyzing(false);
          return;
        }
        if (board.isDraw()) {
          pvBufferRef.current.clear();
          pvBufferRef.current.set(1, {
            multipv: 1,
            depth: 99,
            scoreCp: 0,
            cp: 0,
            mate: null,
            pv: [],
            fen: searchFen,
            source: 'local-nnue',
          });
          flushPvBuffer(true);
          setIsAnalyzing(false);
          return;
        }
      } catch {}

      if (isSearchingRef.current) {
        pendingSearchRef.current = {
          fen: searchFen,
          depth,
          multiPv,
          isInfinite: infinite,
        };
        if (activeSearchRef.current) {
          activeSearchRef.current.stopRequested = true;
        }
        try {
          worker.postMessage('stop');
        } catch {}
        return;
      }

      pendingSearchRef.current = null;
      pvBufferRef.current.clear();
      setLocalLines([]);
      activeSearchRef.current = {
        fen: searchFen,
        turn,
        stopRequested: false,
        isInfinite: infinite,
      };
      isSearchingRef.current = true;
      setIsAnalyzing(true);
      setIsInfinite(infinite);

      try {
        if (workerMultiPvRef.current !== multiPv) {
          workerMultiPvRef.current = multiPv;
          worker.postMessage(`setoption name MultiPV value ${multiPv}`);
        }
        worker.postMessage(`position fen ${searchFen}`);
        worker.postMessage(infinite ? 'go infinite' : `go depth ${depth}`);
      } catch (err) {
        isSearchingRef.current = false;
        setIsAnalyzing(false);
        setError(tk('Stockfish 19 stopped with an error.'));
      }
    },
    [flushPvBuffer]
  );

  // Worker lifecycle: spawn when active && enabled, terminate cleanly when disabled/unmounted
  useEffect(() => {
    const shouldRun = active && settingsHydrated && settings.enabled;
    if (!shouldRun || typeof window === 'undefined') {
      if (workerRef.current) {
        try {
          workerRef.current.postMessage('quit');
          workerRef.current.terminate();
        } catch {}
        workerRef.current = null;
      }
      workerReadyRef.current = false;
      isSearchingRef.current = false;
      activeSearchRef.current = null;
      pendingSearchRef.current = null;
      setIsReady(false);
      setIsAnalyzing(false);
      setIsInfinite(false);
      return;
    }

    let disposed = false;

    const bootWorker = (scriptPath: string) => {
      if (disposed) return;
      try {
        const w = new Worker(scriptPath);
        workerRef.current = w;
        workerReadyRef.current = false;
        workerMultiPvRef.current = targetMultiPvRef.current;

        w.onmessage = (event) => {
          if (disposed) return;
          const line = typeof event.data === 'string' ? event.data : '';
          if (!line) return;

          if (line === 'uciok') {
            if (isMultiThreadWasmSupported()) {
              const hw =
                typeof navigator !== 'undefined' ? navigator.hardwareConcurrency || 2 : 2;
              const threads = Math.max(1, Math.min(4, hw - 1));
              w.postMessage(`setoption name Threads value ${threads}`);
            }
            w.postMessage('setoption name Hash value 64');
            w.postMessage(`setoption name MultiPV value ${workerMultiPvRef.current}`);
            w.postMessage('isready');
            return;
          }

          if (line === 'readyok' || line.includes('readyok')) {
            workerReadyRef.current = true;
            setIsReady(true);
            setError(null);

            // Start immediately if Cloud hasn't already satisfied this FEN
            const targetFen = currentFenRef.current;
            if (targetFen && cloudSatisfiedFenRef.current !== targetFen) {
              dispatchSearchToWorker(
                targetFen,
                targetDepthRef.current,
                targetMultiPvRef.current,
                false
              );
            }
            return;
          }

          if (
            line.startsWith('info') &&
            (line.includes('score cp') || line.includes('score mate'))
          ) {
            const job = activeSearchRef.current;
            if (!job || job.stopRequested || job.fen !== currentFenRef.current) {
              return;
            }

            const depthMatch = line.match(/\bdepth\s+(\d+)/);
            const multipvMatch = line.match(/\bmultipv\s+(\d+)/);
            const cpMatch = line.match(/\bscore cp\s+(-?\d+)/);
            const mateMatch = line.match(/\bscore mate\s+(-?\d+)/);
            const npsMatch = line.match(/\bnps\s+(\d+)/);
            const pvIdx = line.indexOf(' pv ');
            const pvMoves =
              pvIdx >= 0
                ? line
                    .slice(pvIdx + 4)
                    .trim()
                    .split(/\s+/)
                    .filter(Boolean)
                : [];

            const depth = depthMatch ? parseInt(depthMatch[1], 10) : 1;
            const multipv = multipvMatch ? parseInt(multipvMatch[1], 10) : 1;
            const isBound =
              line.includes('upperbound') || line.includes('lowerbound');

            const existing = pvBufferRef.current.get(multipv);
            // Ignore aspiration bound ticks on PV 1 if an exact line is already present
            if (multipv === 1 && isBound && existing) {
              return;
            }

            const sign = job.turn === 'w' ? 1 : -1;
            const rawMate = mateMatch ? parseInt(mateMatch[1], 10) : null;
            const rawCp = cpMatch ? parseInt(cpMatch[1], 10) : null;
            const mate = rawMate !== null ? sign * rawMate : null;
            const cp = mate !== null ? null : rawCp !== null ? sign * rawCp : null;
            const scoreCp =
              mate !== null ? mateToSortCp(mate) : cp !== null ? cp : 0;

            if (!existing || depth >= existing.depth || multipv > 1) {
              pvBufferRef.current.set(multipv, {
                multipv,
                depth,
                scoreCp,
                cp,
                mate,
                pv: pvMoves.length > 0 ? pvMoves : existing?.pv ?? [],
                fen: job.fen,
                source: 'local-nnue',
                nps: npsMatch ? parseInt(npsMatch[1], 10) : existing?.nps,
              });
              flushPvBuffer(false);
            }
            return;
          }

          if (line.startsWith('bestmove')) {
            isSearchingRef.current = false;
            setIsAnalyzing(false);
            flushPvBuffer(true);

            const nextPending = pendingSearchRef.current;
            pendingSearchRef.current = null;
            if (nextPending) {
              dispatchSearchToWorker(
                nextPending.fen,
                nextPending.depth,
                nextPending.multiPv,
                nextPending.isInfinite
              );
            }
          }
        };

        w.onerror = () => {
          if (disposed) return;
          if (scriptPath.includes('stockfish-19-lite.js')) {
            try {
              w.terminate();
            } catch {}
            bootWorker('/stockfish/stockfish-19-lite-single.js');
          } else {
            setError(tk('Stockfish 19 could not start in this browser.'));
          }
        };

        w.postMessage('uci');
      } catch (err) {
        setError(tk('Stockfish 19 could not start in this browser.'));
      }
    };

    bootWorker(getStockfishScriptPath());

    return () => {
      disposed = true;
      if (flushTimerRef.current) {
        clearTimeout(flushTimerRef.current);
        flushTimerRef.current = null;
      }
      if (workerRef.current) {
        try {
          workerRef.current.postMessage('quit');
          workerRef.current.terminate();
        } catch {}
        workerRef.current = null;
      }
      workerReadyRef.current = false;
      isSearchingRef.current = false;
      activeSearchRef.current = null;
      pendingSearchRef.current = null;
    };
  }, [active, settingsHydrated, settings.enabled, dispatchSearchToWorker, flushPvBuffer]);

  // Orchestrate position / depth / MultiPV / Cloud changes
  useEffect(() => {
    cloudSatisfiedFenRef.current = null;
    setCloudLines([]);
    setIsInfinite(false);

    if (!active || !settingsHydrated || !settings.enabled || !fen) {
      setLocalLines([]);
      setIsAnalyzing(false);
      return;
    }

    let cancelled = false;

    // 1. Check terminal states synchronously
    try {
      const board = new Chess(fen);
      if (board.isCheckmate() || board.isDraw()) {
        if (workerReadyRef.current) {
          dispatchSearchToWorker(fen, settings.depth, settings.multiPv, false);
        }
        return;
      }
    } catch {}

    // 2. Start local SF 19 NNUE immediately if ready (will be superseded cleanly if Lichess cloud eval meets target depth + MultiPV)
    if (workerReadyRef.current) {
      dispatchSearchToWorker(fen, settings.depth, settings.multiPv, false);
    }

    // 3. Query Lichess cloud eval in parallel when enabled
    if (settings.useCloud94Mb || options.forceUseCloud) {
      const cacheKey = `${fen}|${settings.multiPv}`;
      const resolveCloud = async () => {
        let data: LichessCloudEval | null = null;
        if (cloudEvalCache.has(cacheKey)) {
          data = cloudEvalCache.get(cacheKey) ?? null;
        } else {
          data = await fetchCloudEval(fen, settings.multiPv);
          cloudEvalCache.set(cacheKey, data);
        }

        if (cancelled || currentFenRef.current !== fen || !data) return;

        const cLines = buildCloudLines(fen, data);
        if (
          cLines.length > 0 &&
          data.depth >= settings.depth &&
          cLines.length >= Math.min(settings.multiPv, 3)
        ) {
          cloudSatisfiedFenRef.current = fen;
          setCloudLines(cLines.slice(0, settings.multiPv));

          // Stop bounded local search cleanly to save CPU while displaying Cloud Depth 50-75
          if (
            isSearchingRef.current &&
            activeSearchRef.current?.fen === fen &&
            !activeSearchRef.current?.isInfinite
          ) {
            pendingSearchRef.current = null;
            activeSearchRef.current.stopRequested = true;
            try {
              workerRef.current?.postMessage('stop');
            } catch {}
            setIsAnalyzing(false);
          }
        }
      };

      resolveCloud();
    }

    return () => {
      cancelled = true;
    };
  }, [
    fen,
    active,
    settingsHydrated,
    settings.enabled,
    settings.depth,
    settings.multiPv,
    settings.useCloud94Mb,
    options.forceUseCloud,
    dispatchSearchToWorker,
  ]);

  const stop = useCallback(() => {
    pendingSearchRef.current = null;
    if (activeSearchRef.current) {
      activeSearchRef.current.stopRequested = true;
    }
    try {
      workerRef.current?.postMessage('stop');
    } catch {}
    setIsAnalyzing(false);
    setIsInfinite(false);
  }, []);

  const goInfinite = useCallback(() => {
    if (!active || !settings.enabled || !fen) return;
    cloudSatisfiedFenRef.current = null;
    setCloudLines([]);
    if (workerReadyRef.current) {
      dispatchSearchToWorker(fen, settings.depth, settings.multiPv, true);
    }
  }, [active, settings.enabled, settings.depth, settings.multiPv, fen, dispatchSearchToWorker]);

  // Select active lines strictly matching the current FEN
  const { activeLines, source } = useMemo(() => {
    if (!settings.enabled || !fen) {
      return { activeLines: [] as LiveEngineLine[], source: 'local-nnue' as const };
    }

    const matchingCloud = cloudLines.filter((l) => l.fen === fen);
    if (!isInfinite && matchingCloud.length > 0) {
      return {
        activeLines: matchingCloud.slice(0, settings.multiPv),
        source: 'cloud-94mb' as const,
      };
    }

    const matchingLocal = localLines.filter((l) => l.fen === fen);
    return {
      activeLines: matchingLocal.slice(0, settings.multiPv),
      source: 'local-nnue' as const,
    };
  }, [settings.enabled, settings.multiPv, fen, cloudLines, localLines, isInfinite]);

  const topLine = activeLines[0] ?? null;

  const engineScore = useMemo<EngineScore | null>(() => {
    if (!settings.enabled || !topLine) return null;
    if (topLine.mate !== null && topLine.mate !== 0) {
      return { type: 'mate', value: topLine.mate };
    }
    return { type: 'cp', value: topLine.scoreCp };
  }, [settings.enabled, topLine]);

  const bestMoveArrows = useMemo(() => {
    if (!settings.enabled || !settings.showArrows || !topLine || !topLine.pv[0]) {
      return [];
    }
    const uci = topLine.pv[0];
    if (uci.length < 4) return [];
    return [
      {
        from: uci.slice(0, 2),
        to: uci.slice(2, 4),
        color: 'blue',
      },
    ];
  }, [settings.enabled, settings.showArrows, topLine]);

  const positionEval = useMemo<PositionEngineEval | null>(() => {
    if (!settings.enabled || !topLine) return null;
    const uciToSanSafe = (uci?: string) => {
      if (!uci || uci.length < 4) return undefined;
      try {
        const c = new Chess(fen);
        const m = c.move({
          from: uci.slice(0, 2) as Square,
          to: uci.slice(2, 4) as Square,
          promotion: (uci[4] as 'q' | 'r' | 'b' | 'n') || undefined,
        });
        return m?.san;
      } catch {
        return undefined;
      }
    };

    const mappedTopLines: EngineTopLine[] = activeLines.map((l) => ({
      pvIndex: l.multipv,
      moveUci: l.pv[0] || '',
      moveSan: uciToSanSafe(l.pv[0]),
      pvUci: l.pv,
      scoreCp: l.scoreCp,
      cp: l.cp,
      mate: l.mate,
    }));

    return {
      fen,
      scoreCp: topLine.scoreCp,
      mate: topLine.mate,
      depth: topLine.depth,
      bestMoveUci: topLine.pv[0],
      bestMoveSan: uciToSanSafe(topLine.pv[0]),
      topLines: mappedTopLines,
      source: source === 'cloud-94mb' ? 'lichess-cloud' : 'local-stockfish',
      engineLabel: source === 'cloud-94mb' ? 'Lichess cloud' : 'SF 19 NNUE',
    };
  }, [settings.enabled, topLine, activeLines, fen, source]);

  return {
    settings,
    updateSettings,
    isReady: source === 'cloud-94mb' ? true : isReady,
    isAnalyzing: source === 'cloud-94mb' ? false : isAnalyzing,
    isInfinite,
    error,
    lines: activeLines,
    topLine,
    source,
    engineScore,
    positionEval,
    bestMoveArrows,
    goInfinite,
    stop,
  };
}
