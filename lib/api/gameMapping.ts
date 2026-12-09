import type { ImportedGame } from '@/types/chess';

/**
 * Turns platform game records into ImportedGame, keeping only finished standard chess between two people.
 * Pure, so the rules can be tested without the network.
 */

const STANDARD_START = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';

/** Lichess statuses of games that never really finished; their result means nothing. */
const LICHESS_UNFINISHED = new Set(['created', 'started', 'aborted', 'noStart', 'unknownFinish']);

type Json = Record<string, unknown>;

const obj = (v: unknown): Json | undefined => (v && typeof v === 'object' ? (v as Json) : undefined);
const num = (v: unknown): number | undefined => (typeof v === 'number' && Number.isFinite(v) ? v : undefined);

/** One line of the Lichess game export (NDJSON), or null when the game should not be analysed. */
export function mapLichessGame(raw: Json): ImportedGame | null {
  const status = typeof raw.status === 'string' ? raw.status : undefined;
  if (status && LICHESS_UNFINISHED.has(status)) return null;
  const variant = typeof raw.variant === 'string' ? raw.variant : 'standard';
  if (variant !== 'standard') return null; // chess960, fromPosition and the other variants
  const players = obj(raw.players);
  const whitePlayer = obj(players?.white);
  const blackPlayer = obj(players?.black);
  // Games against the Lichess AI say nothing about how the player handles people.
  if (whitePlayer?.aiLevel !== undefined || blackPlayer?.aiLevel !== undefined) return null;

  const whiteName = String(obj(whitePlayer?.user)?.name ?? 'Anonymous');
  const blackName = String(obj(blackPlayer?.user)?.name ?? 'Anonymous');
  const whiteAcc = num(obj(whitePlayer?.analysis)?.accuracy);
  const blackAcc = num(obj(blackPlayer?.analysis)?.accuracy);
  const opening = obj(raw.opening);
  const winner = raw.winner;
  const created = num(raw.createdAt) ?? num(raw.lastMoveAt);

  return {
    id: String(raw.id ?? ''),
    platform: 'lichess',
    pgn: String(raw.pgn ?? ''),
    white: whiteName,
    black: blackName,
    whiteRating: num(whitePlayer?.rating) ?? 0,
    blackRating: num(blackPlayer?.rating) ?? 0,
    // Without a winner a finished game is a draw (agreement, stalemate, timeout vs insufficient material…).
    result: winner === 'white' ? '1-0' : winner === 'black' ? '0-1' : '1/2-1/2',
    timeControl: String(raw.speed ?? ''),
    rated: typeof raw.rated === 'boolean' ? raw.rated : undefined,
    date: new Date(created ?? Date.now()).toISOString().split('T')[0],
    opening: typeof opening?.name === 'string' ? opening.name : undefined,
    accuracies: whiteAcc !== undefined && blackAcc !== undefined ? { white: whiteAcc, black: blackAcc } : undefined,
    termination: status,
    rawAnalysis: Array.isArray(raw.analysis) ? (raw.analysis as ImportedGame['rawAnalysis']) : undefined,
  };
}

export interface ChessComGame {
  url: string;
  pgn?: string;
  time_control: string;
  time_class?: string;
  end_time: number;
  rated?: boolean;
  rules?: string;
  initial_setup?: string;
  accuracies?: { white: number; black: number };
  white: { username: string; rating: number; result: string };
  black: { username: string; rating: number; result: string };
}

/** Chess.com result codes that end a game drawn. */
const CHESSCOM_DRAW = new Set(['agreed', 'repetition', 'stalemate', 'insufficient', '50move', 'timevsinsufficient']);

/** One game of a Chess.com monthly archive, or null when the game should not be analysed. */
export function mapChessComGame(game: ChessComGame): ImportedGame | null {
  if (game.rules && game.rules !== 'chess') return null; // chess960, bughouse, crazyhouse…
  if (game.initial_setup && game.initial_setup.trim() !== STANDARD_START) return null; // custom start position
  const w = game.white.result;
  const b = game.black.result;
  let result: string;
  if (w === 'win') result = '1-0';
  else if (b === 'win') result = '0-1';
  else if (CHESSCOM_DRAW.has(w) && CHESSCOM_DRAW.has(b)) result = '1/2-1/2';
  else return null; // unknown or unfinished
  const loserCode = w === 'win' ? b : b === 'win' ? w : w;
  return {
    id: game.url.split('/').pop() ?? String(game.end_time),
    platform: 'chesscom',
    pgn: game.pgn ?? '',
    white: game.white.username,
    black: game.black.username,
    whiteRating: game.white.rating,
    blackRating: game.black.rating,
    result,
    timeControl: game.time_control,
    rated: typeof game.rated === 'boolean' ? game.rated : undefined,
    date: new Date(game.end_time * 1000).toISOString().split('T')[0],
    accuracies: game.accuracies,
    termination: loserCode,
  };
}
