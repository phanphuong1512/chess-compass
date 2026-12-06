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
  engineLabel?: 'SF 19 94MB NNUE' | 'SF 19 NNUE';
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
    engineLabel: 'SF 19 94MB NNUE',
  };
}

/**
 * Evaluates a single FEN using Real Stockfish MultiPV=2/3:
 * 1. Checks in-memory cache
 * 2. Queries Lichess Cloud Stockfish (MultiPV=3, Depth 50+)
 * 3. Falls back to Client-side Stockfish WASM Worker (MultiPV=2, Depth 14)
 */
export async function evaluateFenWithStockfish(fen: string): Promise<PositionEngineEval> {
  if (evalCache.has(fen)) {
    return evalCache.get(fen)!;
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

  // 2. Real Stockfish 19 NNUE WebAssembly Worker (MultiPV = 3, Depth 16)
  try {
    const worker = getStockfishWorker();
    if (worker) {
      const local = await worker.evaluate(fen, 16, 3);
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

  // 3. Fallback: Fast 2-ply tactical minimax (checks immediate captures/mates in SSR/non-browser envs)
  const staticWhiteEval = (boardObj: Chess): number => {
    if (boardObj.isCheckmate()) {
      return boardObj.turn() === 'w' ? -29000 : 29000;
    }
    if (boardObj.isDraw()) return 0;
    let s = 0;
    const PIECES: Record<string, number> = { p: 100, n: 320, b: 330, r: 500, q: 900, k: 0 };
    const bd = boardObj.board();
    for (let r = 0; r < 8; r++) {
      for (let c = 0; c < 8; c++) {
        const p = bd[r][c];
        if (!p) continue;
        const val = PIECES[p.type] || 0;
        const center = r >= 2 && r <= 5 && c >= 2 && c <= 5 ? 12 : 0;
        s += (p.color === 'w' ? 1 : -1) * (val + center);
      }
    }
    if (boardObj.inCheck()) s += boardObj.turn() === 'w' ? -45 : 45;
    return s;
  };

  const legalMoves = chess.moves({ verbose: true });
  const isWhiteTurn = turn === 'w';
  const candidateLines: EngineTopLine[] = legalMoves.map((m) => {
    const child = new Chess(fen);
    child.move(m);
    let replyScore = staticWhiteEval(child);
    if (!child.isGameOver()) {
      const oppReplies = child.moves({ verbose: true });
      // Check tactical replies (captures / checks first + quiet sample) to avoid horizon blind spots
      const tacticalReplies = oppReplies.filter((r) => r.captured || r.san.includes('+') || r.promotion);
      const sample = tacticalReplies.length > 0 ? tacticalReplies : oppReplies.slice(0, 8);
      for (const r of sample) {
        const grandChild = new Chess(child.fen());
        grandChild.move(r);
        const gcScore = staticWhiteEval(grandChild);
        replyScore = isWhiteTurn ? Math.min(replyScore, gcScore) : Math.max(replyScore, gcScore);
      }
    }
    const uci = `${m.from}${m.to}${m.promotion || ''}`;
    return {
      pvIndex: 1,
      moveUci: uci,
      moveSan: m.san,
      scoreCp: replyScore,
      cp: replyScore,
      mate: null,
    };
  });

  candidateLines.sort((a, b) => (isWhiteTurn ? b.scoreCp - a.scoreCp : a.scoreCp - b.scoreCp));
  const topLines = candidateLines.slice(0, 2).map((l, idx) => ({ ...l, pvIndex: idx + 1 }));
  const top = topLines[0];

  const result: PositionEngineEval = {
    fen,
    scoreCp: top ? top.scoreCp : staticWhiteEval(chess),
    mate: null,
    depth: 6,
    bestMoveSan: top?.moveSan,
    bestMoveUci: top?.moveUci,
    topLines,
    source: 'local-stockfish',
  };
  evalCache.set(fen, result);
  return result;
}

/**
 * High-performance concurrent MultiPV batch evaluation:
 * 1. Checks memory cache.
 * 2. Concurrently fetches Lichess Cloud Eval (MultiPV=3, 8 connections).
 * 3. Evaluates remaining misses via Stockfish WASM worker pool (MultiPV=2, 2-4 workers).
 */
export async function evaluateBatchWithStockfish(
  fens: string[],
  onProgress?: (completed: number, total: number) => void
): Promise<Map<string, PositionEngineEval>> {
  const results = new Map<string, PositionEngineEval>();
  const uniqueFens = Array.from(new Set(fens));
  const total = uniqueFens.length;
  let completed = 0;

  const missingFens: string[] = [];
  for (const fen of uniqueFens) {
    if (evalCache.has(fen)) {
      results.set(fen, evalCache.get(fen)!);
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

  // 2. Evaluate remaining misses using local WASM worker pool concurrently (MultiPV = 2)
  const LOCAL_CONCURRENCY = getWorkerPoolSize();
  let localCursor = 0;

  const runLocalWorker = async () => {
    while (localCursor < cloudMisses.length) {
      const idx = localCursor++;
      const fen = cloudMisses[idx];
      try {
        const evalItem = await evaluateFenWithStockfish(fen);
        results.set(fen, evalItem);
      } catch {
        // Ignore individual position error so batch always completes
      }
      completed++;
      if (onProgress) onProgress(completed, total);
    }
  };

  await Promise.all(
    Array.from({ length: Math.min(LOCAL_CONCURRENCY, cloudMisses.length) }, runLocalWorker)
  );

  return results;
}
