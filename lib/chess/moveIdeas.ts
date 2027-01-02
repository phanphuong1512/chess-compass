import { Chess, type Color, type Move, type PieceSymbol, type Square } from 'chess.js';
import { englishT, tk, type Translator } from '@/lib/i18n';

/*
 * What a move does, in words, read from the board only: captures, threats, pins, defence, development.
 * A threat or a hanging piece is counted by playing the captures out, so nothing here is a guess.
 */

const NAME: Record<PieceSymbol, string> = { p: tk('pawn'), n: tk('knight'), b: tk('bishop'), r: tk('rook'), q: tk('queen'), k: tk('king') };
const VALUE: Record<PieceSymbol, number> = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 100 };
const CENTRE = ['d4', 'e4', 'd5', 'e5'];
const MAX_IDEAS = 2;

const other = (c: Color): Color => (c === 'w' ? 'b' : 'w');

const uciOf = (uci: string) => ({ from: uci.slice(0, 2), to: uci.slice(2, 4), promotion: uci[4] });

/** The same position with `side` to move; null when that is not a legal position. */
function withTurn(chess: Chess, side: Color): Chess | null {
  if (chess.turn() === side) return new Chess(chess.fen());
  if (chess.inCheck()) return null;
  const parts = chess.fen().split(' ');
  parts[1] = side;
  parts[3] = '-';
  try {
    return new Chess(parts.join(' '));
  } catch {
    return null;
  }
}

/** The best capture on `sq` for the side to move and the material it wins once all recaptures are played. */
function winOn(chess: Chess, sq: Square): { gain: number; san: string } | null {
  const target = chess.get(sq);
  if (!target || target.color === chess.turn() || target.type === 'k') return null;
  // Cheapest attacker first; asking only the attackers for moves keeps this fast, and legal moves respect pins.
  let capture: Move | undefined;
  for (const from of chess.attackers(sq, chess.turn()).sort((a, b) => VALUE[chess.get(a)!.type] - VALUE[chess.get(b)!.type])) {
    capture = chess.moves({ square: from, verbose: true }).find((m) => m.to === sq);
    if (capture) break;
  }
  if (!capture) return null;
  chess.move(capture);
  const reply = winOn(chess, sq)?.gain ?? 0;
  chess.undo();
  const gain = VALUE[target.type] - reply;
  return gain > 0 ? { gain, san: capture.san } : null;
}

const pieces = (chess: Chess, color: Color) => chess.board().flat().filter((p) => p !== null && p.color === color) as Array<{ square: Square; type: PieceSymbol; color: Color }>;

/** Pieces of the other side that `side` could win if it were to move. */
function winnable(chess: Chess, side: Color) {
  const pos = withTurn(chess, side);
  if (!pos) return [];
  return pieces(pos, other(side)).flatMap((p) => {
    const win = winOn(pos, p.square);
    return win ? [{ ...p, ...win }] : [];
  });
}

const step = (sq: string, df: number, dr: number): Square | null => {
  const f = sq.charCodeAt(0) - 97 + df;
  const r = Number(sq[1]) + dr;
  return f >= 0 && f < 8 && r >= 1 && r <= 8 ? (`${'abcdefgh'[f]}${r}` as Square) : null;
};

/** An enemy piece the moved slider holds against a more valuable one behind it. */
function pinBy(chess: Chess, from: Square): { front: { square: Square; type: PieceSymbol }; back: PieceSymbol } | null {
  const mover = chess.get(from);
  if (!mover || !'brq'.includes(mover.type)) return null;
  for (const [df, dr] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]]) {
    const diagonal = df !== 0 && dr !== 0;
    if ((mover.type === 'b' && !diagonal) || (mover.type === 'r' && diagonal)) continue;
    let front: { square: Square; type: PieceSymbol } | null = null;
    for (let sq = step(from, df, dr); sq; sq = step(sq, df, dr)) {
      const p = chess.get(sq);
      if (!p) continue;
      if (p.color === mover.color) break;
      if (!front) {
        if (p.type === 'p' || p.type === 'k') break;
        front = { square: sq, type: p.type };
        continue;
      }
      if (p.type === 'k' || (p.type === 'q' && VALUE[front.type] < VALUE.q && mover.type !== 'q')) return { front, back: p.type };
      break;
    }
  }
  return null;
}

/** Up to two short sentences on what the move does; empty when the board shows nothing worth saying. */
export function moveIdeas(fen: string, uci: string, t: Translator = englishT, prev?: { san: string; uci: string }): string[] {
  let before: Chess;
  let after: Chess;
  let move: Move;
  try {
    before = new Chess(fen);
    after = new Chess(fen);
    move = after.move(uciOf(uci));
  } catch {
    return [];
  }
  if (after.isCheckmate()) return [t('Checkmate.')];

  const us = move.color;
  const them = other(us);
  const to = move.to;
  const name = (p: PieceSymbol) => t(NAME[p]);
  const on = (p: { type: PieceSymbol; square: string }) => ({ piece: name(p.type), square: p.square });
  const ideas: string[] = [];
  const lost = winOn(after, to)?.gain ?? 0;

  if (move.captured) {
    const at = { piece: name(move.captured), square: to };
    if (prev?.san.includes('x') && prev.uci.slice(2, 4) === to) ideas.push(t('Takes back on {square}.', at));
    else if (lost > VALUE[move.captured]) ideas.push(t('Gives up the {own} for the {piece} on {square}.', { ...at, own: name(move.piece) }));
    else if (lost === VALUE[move.captured]) ideas.push(t('Trades the {own} for the {piece} on {square}.', { ...at, own: name(move.piece) }));
    else if (!before.attackers(to, them).length) ideas.push(t('Takes the {piece} on {square}, which nothing defended.', at));
    else ideas.push(t('Takes the {piece} on {square}.', at));
  }
  if (after.inCheck()) ideas.push(t('Gives check, so the king must be answered first.'));
  const castled = move.isKingsideCastle() || move.isQueensideCastle();
  if (castled) ideas.push(t('Brings the king to safety and the rook into play.'));

  // Threats that were not there before the move.
  const old = new Set(winnable(before, us).map((p) => p.square));
  const threats = winnable(after, us)
    .filter((p) => !old.has(p.square))
    .sort((a, b) => b.gain - a.gain);
  if (threats.length > 1) {
    const [a, b] = threats;
    ideas.push(t('Threatens two things at once: the {piece} on {square} and the {piece2} on {square2}.', { ...on(a), piece2: name(b.type), square2: b.square }));
  } else if (threats.length) ideas.push(t('Threatens to win the {piece} on {square}.', on(threats[0])));

  const pin = pinBy(after, to);
  if (pin) ideas.push(t('Pins the {piece} on {square} to the {back}.', { ...on(pin.front), back: name(pin.back) }));

  // Our pieces the opponent was threatening, and what the move does about it.
  const danger = winnable(before, them).sort((a, b) => b.gain - a.gain);
  const still = new Set(winnable(after, them).map((p) => p.square));
  const fled = danger.find((p) => p.square === move.from);
  const kept = danger.find((p) => p.square !== move.from && !still.has(p.square) && after.attackers(p.square, us).includes(to));
  if (fled && !lost && !move.captured) ideas.push(t('Saves the {piece}, which was under attack.', on(fled)));
  else if (kept) ideas.push(t('Defends the {piece} on {square}, which was under attack.', on(kept)));
  if (lost && !move.captured) ideas.push(t('Offers the {piece} on {square}: it can be taken.', { piece: name(move.piece), square: to }));

  // A square already named by a threat or a defence is not named again as pressure or support.
  const named = new Set<string>([...threats.map((p) => p.square), ...(kept ? [kept.square] : []), ...(pin ? [pin.front.square] : [])]);
  if (ideas.length < MAX_IDEAS && !castled) ideas.push(...quietIdeas(before, after, move, named, name, t));
  return ideas.slice(0, MAX_IDEAS);
}

/** Development, space and pressure: the point of a move that takes and threatens nothing. */
function quietIdeas(before: Chess, after: Chess, move: Move, named: Set<string>, name: (p: PieceSymbol) => string, t: Translator): string[] {
  const { color: us, piece, from, to } = move;
  const them = other(us);
  const home = us === 'w' ? '1' : '8';
  const up = us === 'w' ? 1 : -1;
  const out: string[] = [];
  const hits = (sq: string) => after.attackers(sq as Square, us).includes(to);
  const list = (sqs: string[]) => sqs.join(', ');

  if (piece === 'p') {
    const rival = [step(to, -1, up), step(to, 1, up)].find((sq) => sq && !named.has(sq) && after.get(sq)?.color === them && after.get(sq)?.type === 'p');
    if (rival) out.push(t('Challenges the pawn on {square}.', { square: rival }));
    else if (CENTRE.includes(to)) out.push(t('Takes space in the centre and controls {squares}.', { squares: list([step(to, -1, up), step(to, 1, up)].filter((s) => s !== null)) }));
    for (const f of ['c', 'f']) {
      const sq = `${f}${home}` as Square;
      const p = before.get(sq);
      if (p?.type !== 'b' || p.color !== us) continue;
      const reach = (pos: Chess) => [step(sq, -1, up), step(sq, 1, up)].filter((s) => s && !pos.get(s)).length;
      if (reach(after) <= reach(before)) continue;
      const corner = from[0] === 'b' || from[0] === 'g';
      out.push(corner ? t('Makes room for the bishop on {square}.', { square: from }) : t('Opens the way for the bishop on {square}.', { square: sq }));
    }
    if (!out.length && 'ah'.includes(to[0])) {
      const sq = step(to, to[0] === 'a' ? 1 : -1, up);
      if (sq && !after.get(sq)) out.push(t('Keeps enemy pieces off {square}.', { square: sq }));
    }
    const kept = [step(to, -1, up), step(to, 1, up)].find((sq) => sq && after.get(sq)?.color === us && after.get(sq)?.type !== 'k' && !named.has(sq));
    if (!out.length && kept) out.push(t('Supports the {piece} on {square}.', { piece: name(after.get(kept)!.type), square: kept }));
    const free = [step(to, -1, up), step(to, 1, up)].filter((sq) => sq !== null && !after.get(sq));
    if (!out.length && !named.size && free.length) out.push(t('Now controls {squares}.', { squares: list(free as string[]) }));
    return out;
  }

  if ((piece === 'n' || piece === 'b') && from[1] === home) {
    const aims = [...CENTRE, us === 'w' ? 'f7' : 'f2'].filter(hits).slice(0, 3);
    out.push(aims.length ? t('Develops the {piece}, aiming at {squares}.', { piece: name(piece), squares: list(aims) }) : t('Develops the {piece}.', { piece: name(piece) }));
    if (after.getCastlingRights(us).k && 'fg'.includes(from[0]) && !after.get(`f${home}` as Square) && !after.get(`g${home}` as Square)) out.push(t('The king can now castle.'));
  }
  if (piece === 'r' && from[0] !== to[0]) {
    const pawnsOn = (c: Color) => pieces(after, c).some((p) => p.type === 'p' && p.square[0] === to[0]);
    if (!pawnsOn(us)) out.push(pawnsOn(them) ? t('Puts the rook on the half-open {file}-file.', { file: to[0] }) : t('Puts the rook on the open {file}-file.', { file: to[0] }));
  }
  const target = pieces(after, them)
    .filter((p) => p.type !== 'k' && !named.has(p.square) && hits(p.square) && !before.attackers(p.square, us).includes(from))
    .sort((a, b) => VALUE[b.type] - VALUE[a.type])[0];
  if (target) out.push(t('Puts pressure on the {piece} on {square}.', { piece: name(target.type), square: target.square }));
  if (!out.length) {
    const aims = CENTRE.filter((sq) => !named.has(sq) && hits(sq) && !before.attackers(sq as Square, us).includes(from));
    if (aims.length) out.push(t('Now controls {squares}.', { squares: list(aims) }));
  }
  if (!out.length) {
    const kept = pieces(after, us)
      .filter((p) => p.type !== 'k' && p.square !== to && !named.has(p.square) && hits(p.square) && !before.attackers(p.square, us).includes(from))
      .sort((a, b) => VALUE[b.type] - VALUE[a.type])[0];
    if (kept) out.push(t('Supports the {piece} on {square}.', { piece: name(kept.type), square: kept.square }));
  }
  return out;
}

export interface Punishment {
  /** The opponent's move. */
  reply: string;
  mate: boolean;
  /** The piece that is lost; absent for a mate. */
  lost?: { type: PieceSymbol; square: string; gain: number };
}

/**
 * What the opponent can do at once after `playedUci`: mate in one, or win material that the line's own move
 * (`expectedUci`, when known) keeps. Null when the board shows no such punishment.
 */
export function punishmentOf(fen: string, playedUci: string, expectedUci: string | null): Punishment | null {
  try {
    const after = new Chess(fen);
    const played = after.move(uciOf(playedUci));
    const mate = after.moves().find((san) => san.endsWith('#'));
    if (mate) return { reply: mate, mate: true };
    const alsoLost = new Set<string>();
    if (expectedUci) {
      const line = new Chess(fen);
      line.move(uciOf(expectedUci));
      for (const p of winnable(line, line.turn())) alsoLost.add(p.square);
    }
    const won = played.captured ? VALUE[played.captured] : 0;
    const worst = winnable(after, after.turn())
      .filter((p) => p.gain > won && !alsoLost.has(p.square))
      .sort((a, b) => b.gain - a.gain)[0];
    return worst ? { reply: worst.san, mate: false, lost: { type: worst.type, square: worst.square, gain: worst.gain } } : null;
  } catch {
    return null;
  }
}

/** `punishmentOf` in words; null means the move is only "not this line". */
export function whyMoveFails(fen: string, playedUci: string, expectedUci: string, t: Translator = englishT): string | null {
  const p = punishmentOf(fen, playedUci, expectedUci);
  if (!p) return null;
  if (!p.lost) return t('It allows {reply}, checkmate.', { reply: p.reply });
  return t('It leaves the {piece} on {square} hanging: {reply} wins material.', { piece: t(NAME[p.lost.type]), square: p.lost.square, reply: p.reply });
}

/** Material a move wins at once: what it takes, less what is taken back (0 for a quiet or even move). */
export function materialWonBy(fen: string, uci: string): number {
  try {
    const chess = new Chess(fen);
    const move = chess.move(uciOf(uci));
    return Math.max(0, (move.captured ? VALUE[move.captured] : 0) - (winOn(chess, move.to)?.gain ?? 0));
  } catch {
    return 0;
  }
}

/** The same position with the other side to move ("pass"); null when the side to move is in check. */
export function passedFen(fen: string): string | null {
  try {
    const chess = new Chess(fen);
    return withTurn(chess, other(chess.turn()))?.fen() ?? null;
  } catch {
    return null;
  }
}
