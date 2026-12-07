/** Extracts clocks, time control, start time and termination from a raw PGN + platform code. */

export type Termination =
  | 'checkmate'
  | 'resign'
  | 'timeout'
  | 'abandoned'
  | 'agreement'
  | 'repetition'
  | 'stalemate'
  | 'insufficient'
  | 'fifty-move'
  | 'timeout-vs-insufficient'
  | 'other';

export interface PgnExtras {
  /** Seconds left on the mover's clock after each ply, or null when the PGN has no clocks. */
  clocks: number[] | null;
  clockInitial: number | null;
  clockIncrement: number | null;
  startedAt: number | null;
}

export function parseClockComments(pgn: string): number[] {
  const out: number[] = [];
  const re = /\[%clk\s+(\d+):(\d{1,2}):(\d{1,2}(?:\.\d+)?)\]/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(pgn)) !== null) {
    out.push(Number(m[1]) * 3600 + Number(m[2]) * 60 + Number(m[3]));
  }
  return out;
}

function header(pgn: string, name: string): string | null {
  const m = pgn.match(new RegExp(`\\[${name}\\s+"([^"]*)"\\]`));
  return m ? m[1] : null;
}

export function parsePgnExtras(pgn: string, plyCount: number): PgnExtras {
  const clockList = parseClockComments(pgn);
  const clocks = clockList.length > 0 && clockList.length === plyCount ? clockList : null;

  let clockInitial: number | null = null;
  let clockIncrement: number | null = null;
  const tc = header(pgn, 'TimeControl');
  const tcMatch = tc?.match(/^(\d+)(?:\+(\d+))?$/);
  if (tcMatch) {
    clockInitial = Number(tcMatch[1]);
    clockIncrement = Number(tcMatch[2] ?? 0);
  }

  let startedAt: number | null = null;
  const date = header(pgn, 'UTCDate') ?? header(pgn, 'Date');
  const time = header(pgn, 'UTCTime') ?? header(pgn, 'StartTime');
  const dm = date?.match(/^(\d{4})\.(\d{2})\.(\d{2})$/);
  if (dm) {
    const tm = time?.match(/^(\d{2}):(\d{2}):(\d{2})/);
    startedAt = Date.UTC(
      Number(dm[1]),
      Number(dm[2]) - 1,
      Number(dm[3]),
      tm ? Number(tm[1]) : 12,
      tm ? Number(tm[2]) : 0,
      tm ? Number(tm[3]) : 0
    );
  }

  return { clocks, clockInitial, clockIncrement, startedAt };
}

/**
 * Normalises the end reason. `code` is the platform code kept on the imported game
 * (Lichess `status` or the Chess.com result of the losing/drawing side).
 */
export function normalizeTermination(
  code: string | undefined,
  pgn: string,
  finalState: { checkmate: boolean; stalemate: boolean; insufficient: boolean; repetition: boolean }
): Termination {
  if (finalState.checkmate) return 'checkmate';
  const c = (code ?? '').toLowerCase();
  switch (c) {
    case 'mate':
    case 'checkmated':
      return 'checkmate';
    case 'resign':
    case 'resigned':
      return 'resign';
    case 'outoftime':
    case 'timeout':
      // Lichess "timeout" means the player left the game; Chess.com "timeout" is a flag.
      return code === 'timeout' && pgn.includes('lichess.org') ? 'abandoned' : 'timeout';
    case 'abandoned':
      return 'abandoned';
    case 'agreed':
      return 'agreement';
    case 'repetition':
      return 'repetition';
    case 'stalemate':
      return 'stalemate';
    case 'insufficient':
    case 'insufficientmaterialclaim':
      return 'insufficient';
    case '50move':
      return 'fifty-move';
    case 'timevsinsufficient':
      return 'timeout-vs-insufficient';
    default:
      break;
  }

  const text = (header(pgn, 'Termination') ?? '').toLowerCase();
  if (text.includes('checkmate')) return 'checkmate';
  if (text.includes('resignation')) return 'resign';
  if (text.includes('timeout vs insufficient')) return 'timeout-vs-insufficient';
  if (text.includes('on time') || text.includes('time forfeit')) return 'timeout';
  if (text.includes('abandon')) return 'abandoned';
  if (text.includes('agreement')) return 'agreement';
  if (text.includes('repetition')) return 'repetition';
  if (text.includes('stalemate')) return 'stalemate';
  if (text.includes('insufficient')) return 'insufficient';
  if (text.includes('50-move') || text.includes('50 move')) return 'fifty-move';

  if (finalState.stalemate) return 'stalemate';
  if (finalState.insufficient) return 'insufficient';
  if (finalState.repetition) return 'repetition';
  // Lichess "Normal" without mate: a decisive game ended by resignation; a draw by agreement.
  if (c === 'draw') return 'agreement';
  if (text === 'normal') return 'resign';
  return 'other';
}
