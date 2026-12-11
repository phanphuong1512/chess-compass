import { Chess } from 'chess.js';

/**
 * The repertoire builder keeps its place in the URL so a reload (or a shared link)
 * reopens the same repertoire at the same position:
 *
 *   /repertoire?r=<repertoireId>&line=e2e4.e7e5.g1f3&ply=1
 *
 * `line` is the move list in UCI, `ply` the index of the shown move when it is not the
 * last one (-1 = starting position). Everything is validated: an unknown id, a malformed
 * move or an illegal move only shortens what is restored, it never throws.
 */

export const MAX_URL_LINE_PLIES = 300;
const ID_PATTERN = /^[A-Za-z0-9_-]{1,100}$/;
const UCI_PATTERN = /^[a-h][1-8][a-h][1-8][qrbn]?$/;

export interface RepertoireUrlState {
  repertoireId: string;
  ucis: string[];
  /** Index into `ucis` of the shown move; -1 = starting position. */
  ply: number;
}

export function buildRepertoireSearch(state: RepertoireUrlState | null): string {
  if (!state || !ID_PATTERN.test(state.repertoireId)) return '';
  const params = new URLSearchParams();
  params.set('r', state.repertoireId);
  const ucis = state.ucis.slice(0, MAX_URL_LINE_PLIES);
  if (ucis.length > 0) {
    params.set('line', ucis.join('.'));
    const ply = Math.max(-1, Math.min(state.ply, ucis.length - 1));
    if (ply !== ucis.length - 1) params.set('ply', String(ply));
  }
  // URLSearchParams would escape nothing here (ids, squares and dots are URL-safe).
  return `?${params.toString()}`;
}

export function parseRepertoireSearch(search: string): RepertoireUrlState | null {
  const params = new URLSearchParams(search);
  const repertoireId = params.get('r');
  if (!repertoireId || !ID_PATTERN.test(repertoireId)) return null;

  const ucis: string[] = [];
  for (const move of (params.get('line') ?? '').split('.')) {
    if (ucis.length >= MAX_URL_LINE_PLIES || !UCI_PATTERN.test(move)) break;
    ucis.push(move);
  }

  const rawPly = params.get('ply');
  const parsedPly = rawPly !== null && /^-?\d+$/.test(rawPly) ? Number(rawPly) : ucis.length - 1;
  const ply = Math.max(-1, Math.min(parsedPly, ucis.length - 1));
  return { repertoireId, ucis, ply };
}

export interface ReplayedMove {
  uci: string;
  san: string;
  fromFen: string;
  toFen: string;
}

/** Plays UCI moves from `startFen`, stopping at the first illegal one. */
export function replayUciLine(ucis: string[], startFen?: string): ReplayedMove[] {
  const chess = startFen ? new Chess(startFen) : new Chess();
  const moves: ReplayedMove[] = [];
  for (const uci of ucis) {
    const fromFen = chess.fen();
    try {
      const move = chess.move({
        from: uci.slice(0, 2),
        to: uci.slice(2, 4),
        promotion: uci.length > 4 ? uci[4] : undefined,
      });
      moves.push({ uci, san: move.san, fromFen, toFen: chess.fen() });
    } catch {
      break;
    }
  }
  return moves;
}
