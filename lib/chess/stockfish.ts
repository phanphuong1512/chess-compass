import { Chess, type Square } from 'chess.js';
import { fetchCloudEval } from '@/lib/api/lichess';

export interface EngineTopLine {
  pvIndex: number; // 1..5
  moveUci: string;
  moveSan?: string;
  pvUci?: string[];
  scoreCp: number; // Centipawns from White's perspective (+ = White better, - = Black better)
  cp: number | null; // Centipawns from White's perspective (null when mate)
  mate: number | null; // Mate-in-N from White's perspective (+ = White mates, - = Black mates)
}

export interface PositionEngineEval {
  fen: string;
  scoreCp: number; // Centipawns strictly from White's perspective (+ = White better, - = Black better)
  mate?: number | null;
  depth: number;
  bestMoveSan?: string;
  bestMoveUci?: string;
  topLines?: EngineTopLine[];
  source: 'lichess-cloud' | 'local-stockfish';
  engineLabel?: 'Lichess cloud' | 'SF 19 NNUE';
}

export function isMultiThreadWasmSupported(): boolean {
  return (
    typeof SharedArrayBuffer !== 'undefined' &&
    typeof crossOriginIsolated !== 'undefined' &&
    crossOriginIsolated
  );
}

export function getStockfishScriptPath(): string {
  return isMultiThreadWasmSupported()
    ? '/stockfish/stockfish-19-lite.js'
    : '/stockfish/stockfish-19-lite-single.js';
}

// In-memory cache for fast repeated lookups
const evalCache = new Map<string, PositionEngineEval>();

interface WorkerRawLine {
  depth: number;
  cp: number | null;
  mate: number | null;
  moveUci?: string;
  pvUci?: string[];
}

interface WorkerEvalResult {
  scoreCp: number;
  mate: number | null;
  bestMoveUci?: string;
  depth: number;
  lines: Array<{
    pvIndex: number;
    cp: number | null;
    mate: number | null;
    moveUci: string;
    pvUci?: string[];
  }>;
}

function mateToSortCp(mateInMoves: number): number {
  const sign = mateInMoves >= 0 ? 1 : -1;
  return sign * (30000 - Math.min(20, Math.abs(mateInMoves)) * 100);
}

class StockfishWorkerEngine {
  private worker: Worker | null = null;
  private isReady = false;
  private stopRequested = false;
  private activeMultiPv = 2;
  private queue: Array<{
    fen: string;
    depth: number;
    multiPv: number;
    resolve: (res: WorkerEvalResult) => void;
  }> = [];
  private isProcessing = false;
  private pvMap = new Map<number, WorkerRawLine>();
  private currentMaxDepth = 0;
  private currentResolver: ((res: WorkerEvalResult) => void) | null = null;
  private stopResolver: (() => void) | null = null;
  private readyResolvers: Array<() => void> = [];

  constructor() {
    this.init(getStockfishScriptPath());
  }

  private init(scriptPath = getStockfishScriptPath()) {
    if (typeof window === 'undefined') return;
    try {
      if (this.worker) {
        try {
          this.worker.terminate();
        } catch {}
      }
      this.isReady = false;
      this.worker = new Worker(scriptPath);

      this.worker.onmessage = (event) => {
        const line = typeof event.data === 'string' ? event.data : '';
        if (!line) return;

        if (line === 'uciok') {
          if (isMultiThreadWasmSupported()) {
            const hw = typeof navigator !== 'undefined' ? navigator.hardwareConcurrency || 2 : 2;
            const threads = Math.max(1, Math.min(4, hw - 1));
            this.worker?.postMessage(`setoption name Threads value ${threads}`);
          }
          this.worker?.postMessage('setoption name Hash value 64');
          this.worker?.postMessage(`setoption name MultiPV value ${this.activeMultiPv}`);
          this.worker?.postMessage('isready');
          return;
        }

        if (line === 'readyok' || line.includes('readyok')) {
          this.isReady = true;
          this.readyResolvers.forEach((fn) => fn());
          this.readyResolvers = [];
          return;
        }

        // Parse UCI evaluation info lines with MultiPV support (SF 19 NNUE)
        if (
          !this.stopRequested &&
          line.startsWith('info') &&
          (line.includes('score cp') || line.includes('score mate'))
        ) {
          const depthMatch = line.match(/\bdepth\s+(\d+)/);
          const multipvMatch = line.match(/\bmultipv\s+(\d+)/);
          const cpMatch = line.match(/\bscore cp\s+(-?\d+)/);
          const mateMatch = line.match(/\bscore mate\s+(-?\d+)/);
          const pvIdx = line.indexOf(' pv ');
          const pvUci =
            pvIdx >= 0 ? line.slice(pvIdx + 4).trim().split(/\s+/).filter(Boolean) : [];

          const depth = depthMatch ? parseInt(depthMatch[1], 10) : this.currentMaxDepth;
          const pvIndex = multipvMatch ? parseInt(multipvMatch[1], 10) : 1;
          const isBound = line.includes('upperbound') || line.includes('lowerbound');
          const cp = cpMatch ? parseInt(cpMatch[1], 10) : null;
          const mate = mateMatch ? parseInt(mateMatch[1], 10) : null;
          const moveUci = pvUci[0];

          const existing = this.pvMap.get(pvIndex);
          // Skip aspiration bound updates if an exact PV line already exists for pvIndex === 1
          if (pvIndex === 1 && isBound && existing) {
            return;
          }

          if (depth > this.currentMaxDepth) {
            this.currentMaxDepth = depth;
          }

          if (!existing || depth >= existing.depth) {
            this.pvMap.set(pvIndex, {
              depth,
              cp: mate !== null ? null : cp,
              mate,
              moveUci: moveUci ?? existing?.moveUci,
              pvUci: pvUci.length > 0 ? pvUci : existing?.pvUci,
            });
          }
          return;
        }

        // Search completed or stopped
        if (line.startsWith('bestmove')) {
          const bestUciMatch = line.match(/bestmove\s+([a-h][1-8][a-h][1-8][qrbn]?)/);
          const bestMoveUci =
            bestUciMatch && bestUciMatch[1] !== '(none)' ? bestUciMatch[1] : undefined;

          if (this.stopResolver) {
            const sr = this.stopResolver;
            this.stopResolver = null;
            sr();
          }

          if (this.currentResolver) {
            const resolver = this.currentResolver;
            this.currentResolver = null;
            resolver(this.assembleResult(bestMoveUci));
          }
        }
      };

      this.worker.onerror = (err) => {
        console.warn('Stockfish 19 NNUE worker error:', err);
        if (scriptPath.includes('stockfish-19-lite.js')) {
          this.init('/stockfish/stockfish-19-lite-single.js');
        }
      };

      this.worker.postMessage('uci');
    } catch (err) {
      console.warn('Failed to start Stockfish 19 NNUE worker:', err);
      this.worker = null;
    }
  }

  private assembleResult(fallbackBestUci?: string): WorkerEvalResult {
    const entries = Array.from(this.pvMap.entries())
      .sort((a, b) => a[0] - b[0])
      .filter(([, v]) => v.moveUci || fallbackBestUci)
      .map(([pvIndex, v]) => ({
        pvIndex,
        cp: v.cp,
        mate: v.mate,
        moveUci: v.moveUci || fallbackBestUci || '',
        pvUci: v.pvUci,
      }));

    const top = entries[0];
    const scoreCp =
      top?.mate !== null && top?.mate !== undefined
        ? mateToSortCp(top.mate)
        : top?.cp ?? 0;

    return {
      scoreCp,
      mate: top?.mate ?? null,
      depth: this.currentMaxDepth || 12,
      bestMoveUci: top?.moveUci || fallbackBestUci,
      lines: entries,
    };
  }

  private async waitUntilReady(): Promise<void> {
    if (this.isReady) return;
    return new Promise((resolve) => {
      this.readyResolvers.push(resolve);
      setTimeout(() => {
        this.isReady = true;
        resolve();
      }, 6000);
    });
  }

  public async evaluate(
    fen: string,
    depth = 16,
    multiPv = 3
  ): Promise<WorkerEvalResult> {
    return new Promise((resolve) => {
      this.queue.push({ fen, depth, multiPv, resolve });
      this.processQueue();
    });
  }

  private async processQueue() {
    if (this.isProcessing || this.queue.length === 0) return;
    this.isProcessing = true;

    await this.waitUntilReady();

    while (this.queue.length > 0) {
      const item = this.queue.shift()!;
      this.pvMap.clear();
      this.currentMaxDepth = 0;
      this.stopRequested = false;

      await new Promise<void>((done) => {
        let timer: ReturnType<typeof setTimeout> | null = null;

        this.currentResolver = (res) => {
          if (timer) clearTimeout(timer);
          item.resolve(res);
          done();
        };

        // Failsafe timer (2200ms) stops search cleanly and awaits bestmove before next FEN
        timer = setTimeout(() => {
          if (this.currentResolver) {
            const resolver = this.currentResolver;
            this.currentResolver = null;
            this.stopRequested = true;
            const snapshot = this.assembleResult();
            let settled = false;
            const finish = () => {
              if (settled) return;
              settled = true;
              this.stopResolver = null;
              resolver(snapshot);
              done();
            };
            this.stopResolver = finish;
            try {
              this.worker?.postMessage('stop');
            } catch {
              finish();
            }
            setTimeout(finish, 300);
          }
        }, 2200);

        try {
          if (this.activeMultiPv !== item.multiPv) {
            this.activeMultiPv = item.multiPv;
            this.worker?.postMessage(`setoption name MultiPV value ${item.multiPv}`);
          }
          this.worker?.postMessage(`position fen ${item.fen}`);
          this.worker?.postMessage(`go depth ${item.depth}`);
        } catch {
          if (this.currentResolver) {
            const resolver = this.currentResolver;
            this.currentResolver = null;
            resolver({ scoreCp: 0, mate: null, depth: 1, lines: [] });
            done();
          }
        }
      });
    }

    this.isProcessing = false;
  }

  public destroy() {
    this.worker?.terminate();
    this.worker = null;
  }
}

let workerPool: StockfishWorkerEngine[] | null = null;
let workerRoundRobin = 0;

function getWorkerPoolSize(): number {
  if (typeof navigator !== 'undefined' && typeof navigator.hardwareConcurrency === 'number') {
    return Math.min(4, Math.max(2, navigator.hardwareConcurrency - 1));
  }
  return 2;
}

function getStockfishWorker(): StockfishWorkerEngine | null {
  if (typeof window === 'undefined') return null;
  if (!workerPool) {
    const count = getWorkerPoolSize();
    workerPool = Array.from({ length: count }, () => new StockfishWorkerEngine());
  }
  const worker = workerPool[workerRoundRobin % workerPool.length];
  workerRoundRobin++;
  return worker;
}

function uciToSan(fen: string, uci?: string): string | undefined {
  if (!uci || uci.length < 4) return undefined;
  try {
    const chess = new Chess(fen);
    const move = chess.move({
      from: uci.slice(0, 2) as Square,
      to: uci.slice(2, 4) as Square,
      promotion: (uci[4] as 'q' | 'r' | 'b' | 'n') || undefined,
    });
    return move?.san;
  } catch {
    return undefined;
  }
}

function buildFromCloudResponse(
  fen: string,
  cloud: NonNullable<Awaited<ReturnType<typeof fetchCloudEval>>>
): PositionEngineEval | null {
  if (!cloud.pvs || cloud.pvs.length === 0) return null;

  const topLines: EngineTopLine[] = cloud.pvs.slice(0, 5).map((pv, idx) => {
    const pvUci = pv.moves ? pv.moves.trim().split(/\s+/).filter(Boolean) : [];
    const moveUci = pvUci[0] || '';
    const mate = pv.mate ?? null;
    const cp = mate !== null ? null : pv.cp ?? 0;
    const scoreCp = mate !== null ? mateToSortCp(mate) : cp ?? 0;
    return {
      pvIndex: idx + 1,
      moveUci,
      moveSan: uciToSan(fen, moveUci),
      pvUci,
      scoreCp,
      cp,
      mate,
    };
  });

  const best = topLines[0];
  return {
    fen,
    scoreCp: best.scoreCp,
    mate: best.mate,
    depth: cloud.depth,
    bestMoveSan: best.moveSan,
    bestMoveUci: best.moveUci || undefined,
    topLines,
    source: 'lichess-cloud',
    engineLabel: 'Lichess cloud',
  };
}

/**
 * Evaluates a single FEN using Real Stockfish MultiPV=2/3:
 * 1. Checks in-memory cache
 * 2. Queries Lichess Cloud Stockfish (MultiPV=3, Depth 50+)
 * 3. Falls back to Client-side Stockfish WASM Worker (MultiPV=2, Depth 14)
 */
export class EngineUnavailableError extends Error {
  constructor(public readonly fen: string) {
    super('Engine evaluation unavailable');
  }
}

/** `allowLocal: false` asks only the servers: no engine download or CPU use on this device. */
export async function evaluateFenWithStockfish(fen: string, depth = 16, allowLocal = true): Promise<PositionEngineEval> {
  const cachedEval = evalCache.get(fen);
  if (cachedEval && cachedEval.depth >= depth) {
    return cachedEval;
  }

  const chess = new Chess(fen);
  const turn = chess.turn();

  // Check immediate terminal state first (checkmate / stalemate)
  if (chess.isCheckmate()) {
    const whiteScoreCp = turn === 'w' ? -30000 : 30000;
    const res: PositionEngineEval = {
      fen,
      scoreCp: whiteScoreCp,
      mate: 0,
      depth: 99,
      topLines: [],
      source: 'local-stockfish',
    };
    evalCache.set(fen, res);
    return res;
  }
  if (chess.isDraw()) {
    const res: PositionEngineEval = {
      fen,
      scoreCp: 0,
      mate: null,
      depth: 99,
      topLines: [],
      source: 'local-stockfish',
    };
    evalCache.set(fen, res);
    return res;
  }

  // 1. Try Lichess Cloud Stockfish (MultiPV = 3)
  try {
    const cloud = await fetchCloudEval(fen, 3);
    if (cloud) {
      const built = buildFromCloudResponse(fen, cloud);
      if (built) {
        evalCache.set(fen, built);
        return built;
      }
    }
  } catch {}

  // 2. Try Railway native Stockfish NNUE cloud service
  try {
    const railway = await fetchRailwayEval(fen, depth, 3);
    if (railway) {
      evalCache.set(fen, railway);
      return railway;
    }
  } catch {}

  // 2. Real Stockfish 19 NNUE WebAssembly Worker (MultiPV = 3, Depth 16)
  try {
    const worker = allowLocal ? getStockfishWorker() : null;
    if (worker) {
      const local = await worker.evaluate(fen, depth, 3);
      const sign = turn === 'w' ? 1 : -1;

      const topLines: EngineTopLine[] = local.lines.map((l) => {
        const mateWhite = l.mate !== null ? sign * l.mate : null;
        const cpWhite = l.cp !== null ? sign * l.cp : null;
        const scoreCp =
          mateWhite !== null ? mateToSortCp(mateWhite) : cpWhite ?? 0;
        return {
          pvIndex: l.pvIndex,
          moveUci: l.moveUci,
          moveSan: uciToSan(fen, l.moveUci),
          pvUci: l.pvUci,
          scoreCp,
          cp: cpWhite,
          mate: mateWhite,
        };
      });

      const best = topLines[0];
      const whiteScoreCp = best ? best.scoreCp : sign * local.scoreCp;
      const whiteMate = best ? best.mate : local.mate !== null ? sign * local.mate : null;

      const result: PositionEngineEval = {
        fen,
        scoreCp: whiteScoreCp,
        mate: whiteMate,
        depth: local.depth,
        bestMoveSan: best?.moveSan ?? uciToSan(fen, local.bestMoveUci),
        bestMoveUci: best?.moveUci ?? local.bestMoveUci,
        topLines,
        source: 'local-stockfish',
        engineLabel: 'SF 19 NNUE',
      };
      evalCache.set(fen, result);
      return result;
    }
  } catch {}

  // Neither Lichess cloud nor the local Stockfish answered. Do not substitute a material count
  // or a shallow search dressed up as an engine score: callers show "no evaluation" instead.
  throw new EngineUnavailableError(fen);
}

/**
 * High-performance concurrent MultiPV batch evaluation:
 * 1. Checks memory cache.
 * 2. Concurrently fetches Lichess Cloud Eval (MultiPV=3, 8 connections).
 * 3. Evaluates remaining misses via Stockfish WASM worker pool (MultiPV=2, 2-4 workers).
 */
export async function evaluateBatchWithStockfish(
  fens: string[],
  onProgress?: (completed: number, total: number) => void,
  depth = 16
): Promise<Map<string, PositionEngineEval>> {
  const results = new Map<string, PositionEngineEval>();
  const uniqueFens = Array.from(new Set(fens));
  const total = uniqueFens.length;
  let completed = 0;

  const missingFens: string[] = [];
  for (const fen of uniqueFens) {
    const cachedEval = evalCache.get(fen);
    if (cachedEval && cachedEval.depth >= depth) {
      results.set(fen, cachedEval);
      completed++;
    } else {
      missingFens.push(fen);
    }
  }

  if (onProgress) onProgress(completed, total);
  if (missingFens.length === 0) return results;

  // 1. Parallel pool for Lichess Cloud Eval (MultiPV = 3)
  const cloudMisses: string[] = [];
  const CLOUD_CONCURRENCY = 8;
  let cloudCursor = 0;

  const runCloudWorker = async () => {
    while (cloudCursor < missingFens.length) {
      const idx = cloudCursor++;
      const fen = missingFens[idx];

      try {
        const cloud = await fetchCloudEval(fen, 3);
        if (cloud) {
          const built = buildFromCloudResponse(fen, cloud);
          if (built) {
            evalCache.set(fen, built);
            results.set(fen, built);
            completed++;
            if (onProgress) onProgress(completed, total);
            continue;
          }
        }
      } catch {}

      cloudMisses.push(fen);
    }
  };

  await Promise.all(
    Array.from({ length: Math.min(CLOUD_CONCURRENCY, missingFens.length) }, runCloudWorker)
  );

  // 2. Try Railway native Stockfish NNUE cloud batch for remaining misses
  const railwayMisses: string[] = [];
  if (cloudMisses.length > 0) {
    const CHUNK = 20;
    for (let i = 0; i < cloudMisses.length; i += CHUNK) {
      const slice = cloudMisses.slice(i, i + CHUNK);
      const batch = await fetchRailwayBatch(slice, depth, 2).catch(() => null);
      if (!batch) {
        railwayMisses.push(...slice);
        continue;
      }
      for (const fen of slice) {
        const hit = batch.get(fen);
        if (hit) {
          evalCache.set(fen, hit);
          results.set(fen, hit);
          completed++;
          if (onProgress) onProgress(completed, total);
        } else {
          railwayMisses.push(fen);
        }
      }
    }
  }

  // 3. Evaluate any remaining misses using local WASM worker pool concurrently (MultiPV = 2)
  const LOCAL_CONCURRENCY = getWorkerPoolSize();
  let localCursor = 0;

  const runLocalWorker = async () => {
    while (localCursor < railwayMisses.length) {
      const idx = localCursor++;
      const fen = railwayMisses[idx];
      try {
        const evalItem = await evaluateFenWithStockfish(fen, depth);
        results.set(fen, evalItem);
      } catch {
        // Ignore individual position error so batch always completes
      }
      completed++;
      if (onProgress) onProgress(completed, total);
    }
  };

  await Promise.all(
    Array.from({ length: Math.min(LOCAL_CONCURRENCY, railwayMisses.length) }, runLocalWorker)
  );

  return results;
}

const RAILWAY_STOCKFISH_URL =
  (typeof process !== 'undefined' && process.env?.NEXT_PUBLIC_STOCKFISH_API_URL) ||
  'https://stockfish-production-aa9be494.up.railway.app';

interface RailwayEvalLine {
  pvIndex: number;
  moveUci: string;
  pvUci: string[];
  cp: number | null;
  mate: number | null;
}

interface RailwayEvalData {
  fen: string;
  depth: number;
  bestMoveUci: string;
  cp: number | null;
  mate: number | null;
  topLines: RailwayEvalLine[];
}

function buildFromRailwayData(fen: string, data: RailwayEvalData): PositionEngineEval | null {
  if (!data || !Array.isArray(data.topLines)) return null;
  const turn = fen.split(' ')[1] === 'b' ? 'b' : 'w';
  const sign = turn === 'w' ? 1 : -1;

  const topLines: EngineTopLine[] = data.topLines.map((l) => {
    const mateWhite = l.mate !== null ? sign * l.mate : null;
    const cpWhite = l.cp !== null ? sign * l.cp : null;
    const scoreCp = mateWhite !== null ? mateToSortCp(mateWhite) : cpWhite ?? 0;
    return {
      pvIndex: l.pvIndex,
      moveUci: l.moveUci,
      moveSan: uciToSan(fen, l.moveUci),
      pvUci: l.pvUci,
      scoreCp,
      cp: cpWhite,
      mate: mateWhite,
    };
  });

  const best = topLines[0];
  const whiteScoreCp = best ? best.scoreCp : sign * (data.cp ?? 0);
  const whiteMate = best ? best.mate : data.mate !== null ? sign * data.mate : null;

  return {
    fen,
    scoreCp: whiteScoreCp,
    mate: whiteMate,
    depth: data.depth,
    bestMoveSan: best?.moveSan ?? uciToSan(fen, data.bestMoveUci),
    bestMoveUci: best?.moveUci ?? data.bestMoveUci,
    topLines,
    source: 'lichess-cloud',
    engineLabel: 'SF 19 NNUE',
  };
}

async function fetchRailwayEval(fen: string, depth: number, multiPv: number): Promise<PositionEngineEval | null> {
  if (typeof fetch !== 'function') return null;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 10_000);
  try {
    const res = await fetch(`${RAILWAY_STOCKFISH_URL}/eval`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ fen, depth, multiPv }),
      signal: controller.signal,
    });
    if (!res.ok) return null;
    const json = (await res.json()) as { success?: boolean; data?: RailwayEvalData };
    return json.success && json.data ? buildFromRailwayData(fen, json.data) : null;
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

async function fetchRailwayBatch(
  fens: string[],
  depth: number,
  multiPv: number
): Promise<Map<string, PositionEngineEval> | null> {
  if (typeof fetch !== 'function' || fens.length === 0) return null;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 25_000);
  try {
    const res = await fetch(`${RAILWAY_STOCKFISH_URL}/eval-batch`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ fens, depth, multiPv }),
      signal: controller.signal,
    });
    if (!res.ok) return null;
    const json = (await res.json()) as { success?: boolean; data?: RailwayEvalData[] };
    if (!json.success || !Array.isArray(json.data)) return null;
    const map = new Map<string, PositionEngineEval>();
    for (const item of json.data) {
      const built = buildFromRailwayData(item.fen, item);
      if (built) map.set(item.fen, built);
    }
    return map;
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

/**
 * Candidate moves for a sparring bot: local Stockfish only (no cloud cache), MultiPV lines scored
 * from the side to move, mates mapped to ±(10000 − n). Null when the engine cannot run.
 */
export async function engineCandidates(
  fen: string,
  depth = 10,
  multiPv = 6
): Promise<Array<{ uci: string; san: string; score: number }> | null> {
  const worker = getStockfishWorker();
  if (!worker) return null;
  const res = await worker.evaluate(fen, depth, multiPv);
  const out: Array<{ uci: string; san: string; score: number }> = [];
  for (const l of res.lines) {
    if (!l.moveUci) continue;
    const san = uciToSan(fen, l.moveUci);
    if (!san) continue;
    const score = l.mate !== null ? (l.mate > 0 ? 10000 - l.mate : -10000 - l.mate) : l.cp ?? 0;
    out.push({ uci: l.moveUci, san, score });
  }
  return out;
}
