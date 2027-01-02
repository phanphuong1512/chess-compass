import { evalsFromPositions, planEngineScan } from './dossier/engineScan';
import { db } from '@/lib/db';
import { hasEvals } from './mistakes';
import type { IndexedOpponentSample, PlyEval } from './opponentScout';

type IndexedGame = IndexedOpponentSample['games'][number];

export interface MistakeScanState {
  scan: { done: number; total: number } | null;
  scanError: string | null;
  evalOverrides: Map<string, Array<PlyEval | null>>;
}

let state: MistakeScanState = {
  scan: null,
  scanError: null,
  evalOverrides: new Map<string, Array<PlyEval | null>>(),
};

const listeners = new Set<() => void>();
const autoScannedKeys = new Set<string>();

function emit() {
  for (const l of listeners) l();
}

export function subscribeMistakeScan(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function getMistakeScanSnapshot(): MistakeScanState {
  return state;
}

/** Brings back the evaluations of games scanned earlier on this device. */
export async function restoreScannedEvals(gameIds: string[]): Promise<void> {
  const missing = gameIds.filter((id) => !state.evalOverrides.has(id));
  if (!missing.length) return;
  const stored = await db.gameEvals.bulkGet(missing).catch(() => []);
  const next = new Map(state.evalOverrides);
  for (const s of stored) if (s) next.set(s.id, s.evals);
  if (next.size === state.evalOverrides.size) return;
  state = { ...state, evalOverrides: next };
  emit();
}

export function clearMistakeScanError(): void {
  if (!state.scanError) return;
  state = { ...state, scanError: null };
  emit();
}

export async function startMistakeBackgroundScan(
  games: IndexedGame[],
  scanGamesLimit: number,
  scanPlies: number,
  errorMessage: string
): Promise<void> {
  const unanalysed = games.filter((g) => !hasEvals(g) && !state.evalOverrides.has(g.id));
  if (state.scan || unanalysed.length === 0) return;

  const plan = planEngineScan(unanalysed, scanGamesLimit, scanPlies);
  if (plan.fens.length === 0) return;

  state = { ...state, scanError: null, scan: { done: 0, total: plan.fens.length } };
  emit();

  try {
    const { evaluateBatchWithStockfish } = await import('@/lib/chess/stockfish');
    const results = await evaluateBatchWithStockfish(plan.fens, (done, total) => {
      state = { ...state, scan: { done, total } };
      emit();
    });

    const nextOverrides = new Map(state.evalOverrides);
    for (const id of plan.gameIds) {
      const game = games.find((g) => g.id === id);
      if (!game) continue;
      const evals = evalsFromPositions(game, (fen) => results.get(fen), scanPlies).map((e, i) => {
        if (!e) return e;
        const prevFen = i === 0 ? null : game.moves[i - 1].afterFen;
        const best = prevFen ? results.get(prevFen)?.bestMoveUci ?? null : null;
        return best ? { ...e, best } : e;
      });
      nextOverrides.set(id, evals);
      db.gameEvals.put({ id, evals, createdAt: Date.now() }).catch(() => {});
    }
    state = { ...state, evalOverrides: nextOverrides, scan: null };
    emit();
  } catch {
    state = { ...state, scan: null, scanError: errorMessage };
    emit();
  }
}

export function maybeAutoScanMistakes(
  sampleKey: string,
  games: IndexedGame[],
  hasExistingMistakes: boolean,
  scanGamesLimit: number,
  scanPlies: number,
  errorMessage: string
): void {
  if (hasExistingMistakes || state.scan || autoScannedKeys.has(sampleKey)) return;
  const unanalysed = games.filter((g) => !hasEvals(g) && !state.evalOverrides.has(g.id));
  if (unanalysed.length === 0) return;
  autoScannedKeys.add(sampleKey);
  void startMistakeBackgroundScan(games, scanGamesLimit, scanPlies, errorMessage);
}
