import { tk } from '@/lib/i18n';
/**
 * Rule-based pawn-structure classifier.
 *
 * Every rule is written for the case "White owns the structure". To test Black as the
 * owner, the board is mirrored (ranks flipped, colours swapped) and the same rule runs again.
 * Symmetric structures have no owner.
 */

export type StructureId =
  | 'iqp'
  | 'hanging-pawns'
  | 'carlsbad'
  | 'hedgehog'
  | 'maroczy'
  | 'stonewall'
  | 'advance-chain'
  | 'kid-chain'
  | 'benoni'
  | 'big-center'
  | 'sicilian-scheveningen'
  | 'sicilian-najdorf'
  | 'sicilian-dragon'
  | 'sicilian-other'
  | 'closed-e4e5'
  | 'open-center'
  | 'symmetrical'
  | 'other';

export interface StructureInfo {
  id: StructureId;
  name: string;
  /** Who "owns" it, in words, e.g. "the side with the isolated d-pawn". */
  ownerLabel: string | null;
  /** Typical plan for the owner and for the other side. */
  planWith: string;
  planAgainst: string;
}

export const STRUCTURES: Record<StructureId, StructureInfo> = {
  iqp: {
    id: 'iqp',
    name: tk('Isolated queen pawn (isolani)'),
    ownerLabel: tk('side with the isolated d-pawn'),
    planWith: tk('Keep pieces on, use the e5/c5 outposts and attack the king; push d4-d5 at the right moment.'),
    planAgainst: tk('Blockade d5 (knight), trade minor pieces and head for an endgame against the weak pawn.'),
  },
  'hanging-pawns': {
    id: 'hanging-pawns',
    name: tk('Hanging pawns (c+d)'),
    ownerLabel: tk('side with the c- and d-pawn duo'),
    planWith: tk('Keep the duo mobile and use the half-open b- and e-files; advance one pawn to open lines.'),
    planAgainst: tk('Pressure the pawns with rooks and minor pieces to force one forward, then blockade.'),
  },
  carlsbad: {
    id: 'carlsbad',
    name: tk('Carlsbad'),
    ownerLabel: tk('side with the minority attack'),
    planWith: tk('Minority attack b4-b5 to create a weak c-pawn; or central e3-e4 break.'),
    planAgainst: tk('Kingside play (Ne4, f5) or piece activity; avoid passive defence of c6.'),
  },
  hedgehog: {
    id: 'hedgehog',
    name: tk('Hedgehog'),
    ownerLabel: tk('side with the hedgehog (a6-b6-d6-e6)'),
    planWith: tk('Wait, regroup and strike with ...b5 or ...d5 when the opponent overextends.'),
    planAgainst: tk('Keep the bind, avoid premature attacks, prevent ...b5 and ...d5.'),
  },
  maroczy: {
    id: 'maroczy',
    name: tk('Maroczy bind'),
    ownerLabel: tk('side with pawns on c4 and e4'),
    planWith: tk('Use the space, restrain ...b5/...d5, avoid trading too many pieces.'),
    planAgainst: tk('Trade pieces to relieve the cramp and aim for ...b5 or ...f5 breaks.'),
  },
  stonewall: {
    id: 'stonewall',
    name: tk('Stonewall'),
    ownerLabel: tk('side with the c3-d4-e3-f4 wall'),
    planWith: tk('Outpost on e5, kingside attack with g4 or rook lift.'),
    planAgainst: tk('Trade the good bishop, occupy e4/e5 hole and play on the queenside.'),
  },
  'advance-chain': {
    id: 'advance-chain',
    name: tk('Advance chain (French / Caro-Kann)'),
    ownerLabel: tk('side with the pawn on e5'),
    planWith: tk('Space and kingside attack; protect the d4 base.'),
    planAgainst: tk('Attack the base of the chain with ...c5 and ...f6.'),
  },
  'kid-chain': {
    id: 'kid-chain',
    name: tk("King's Indian chain (d5-e4 vs d6-e5)"),
    ownerLabel: tk('side with the pawn on d5'),
    planWith: tk('Queenside expansion c5 and play on the c-file.'),
    planAgainst: tk('Kingside pawn storm with ...f5-f4 and ...g5.'),
  },
  benoni: {
    id: 'benoni',
    name: tk('Benoni'),
    ownerLabel: tk('side with the pawn on d5'),
    planWith: tk('Central break e4-e5, restrain ...b5.'),
    planAgainst: tk('Queenside majority ...b5, piece activity on the long diagonal.'),
  },
  'big-center': {
    id: 'big-center',
    name: tk('Big centre (Grünfeld / exchange)'),
    ownerLabel: tk('side with pawns on d4 and e4'),
    planWith: tk('Support the centre, push d5 when ready, use the passed pawn later.'),
    planAgainst: tk('Pressure d4 with pieces and ...c5; aim for a queenside majority endgame.'),
  },
  'sicilian-scheveningen': {
    id: 'sicilian-scheveningen',
    name: tk('Sicilian small centre (Scheveningen)'),
    ownerLabel: tk('Sicilian side (pawns d6+e6)'),
    planWith: tk('Queenside counterplay on the c-file, ...b5, central ...d5 or ...e5 break.'),
    planAgainst: tk('Kingside attack with g4-g5 or f4-f5.'),
  },
  'sicilian-najdorf': {
    id: 'sicilian-najdorf',
    name: tk('Sicilian with ...e5 (Najdorf / Sveshnikov)'),
    ownerLabel: tk('Sicilian side (pawns d6+e5)'),
    planWith: tk('Fight for d5, ...d5 break, queenside play.'),
    planAgainst: tk('Control and occupy d5 with a knight.'),
  },
  'sicilian-dragon': {
    id: 'sicilian-dragon',
    name: tk('Sicilian Dragon'),
    ownerLabel: tk('Sicilian side (fianchetto on g7)'),
    planWith: tk('Long diagonal pressure, ...Rxc3 exchange sacrifice, queenside attack.'),
    planAgainst: tk('Opposite-side castling, h4-h5 and trade the g7 bishop.'),
  },
  'sicilian-other': {
    id: 'sicilian-other',
    name: tk('Open Sicilian (other)'),
    ownerLabel: tk('Sicilian side'),
    planWith: tk('Use the extra central pawn and the half-open c-file.'),
    planAgainst: tk('Use the lead in development and space for a kingside attack.'),
  },
  'closed-e4e5': {
    id: 'closed-e4e5',
    name: tk('Closed e4/e5 centre (Italian / Spanish)'),
    ownerLabel: null,
    planWith: tk('Slow manoeuvring, d4 or f4/f5 breaks.'),
    planAgainst: tk('Slow manoeuvring, d4 or f4/f5 breaks.'),
  },
  'open-center': {
    id: 'open-center',
    name: tk('Open centre'),
    ownerLabel: null,
    planWith: tk('Piece activity and open files decide; development matters.'),
    planAgainst: tk('Piece activity and open files decide; development matters.'),
  },
  symmetrical: {
    id: 'symmetrical',
    name: tk('Symmetrical'),
    ownerLabel: null,
    planWith: tk('Small edges: better minor pieces, open file control.'),
    planAgainst: tk('Small edges: better minor pieces, open file control.'),
  },
  other: {
    id: 'other',
    name: tk('Other'),
    ownerLabel: null,
    planWith: '',
    planAgainst: '',
  },
};

/** Pawns per colour as a set of "file+rank" keys like "d4" (white) — rank is absolute 1-8. */
interface PawnBoard {
  w: Set<string>;
  b: Set<string>;
}

const FILES = 'abcdefgh';

export function readPawns(fen: string): PawnBoard {
  const board = fen.trim().split(/\s+/)[0] ?? '';
  const rows = board.split('/');
  const w = new Set<string>();
  const b = new Set<string>();
  rows.forEach((row, idx) => {
    const rank = 8 - idx;
    let file = 0;
    for (const ch of row) {
      if (/\d/.test(ch)) {
        file += Number(ch);
        continue;
      }
      if (ch === 'P') w.add(`${FILES[file]}${rank}`);
      if (ch === 'p') b.add(`${FILES[file]}${rank}`);
      file++;
    }
  });
  return { w, b };
}

function flip(board: PawnBoard): PawnBoard {
  const mirror = (sq: string) => `${sq[0]}${9 - Number(sq.slice(1))}`;
  return { w: new Set([...board.b].map(mirror)), b: new Set([...board.w].map(mirror)) };
}

const onFile = (set: Set<string>, file: string) => [...set].some((sq) => sq[0] === file);
const has = (set: Set<string>, ...squares: string[]) => squares.every((sq) => set.has(sq));
const rankOf = (set: Set<string>, file: string): number[] =>
  [...set].filter((sq) => sq[0] === file).map((sq) => Number(sq.slice(1)));

/** Asymmetric rules, written for White as owner. Order matters: most specific first. */
const OWNED_RULES: Array<{ id: StructureId; test: (p: PawnBoard) => boolean }> = [
  {
    id: 'iqp',
    test: ({ w }) =>
      !onFile(w, 'c') && !onFile(w, 'e') && rankOf(w, 'd').some((r) => r >= 3 && r <= 5) && rankOf(w, 'd').length === 1,
  },
  {
    id: 'hanging-pawns',
    test: ({ w }) => {
      if (onFile(w, 'b') || onFile(w, 'e')) return false;
      const c = rankOf(w, 'c');
      const d = rankOf(w, 'd');
      return c.length === 1 && d.length === 1 && c[0] === d[0] && c[0] >= 3 && c[0] <= 5;
    },
  },
  {
    id: 'carlsbad',
    test: ({ w, b }) =>
      has(w, 'd4') &&
      !onFile(w, 'c') &&
      (has(w, 'e3') || has(w, 'e2')) &&
      has(b, 'd5') &&
      (has(b, 'c6') || has(b, 'c7')) &&
      !onFile(b, 'e'),
  },
  {
    id: 'hedgehog',
    test: ({ w, b }) =>
      !onFile(w, 'c') && has(w, 'b3', 'd3', 'e3') && has(b, 'c5', 'e5') && !onFile(b, 'd'),
  },
  {
    id: 'maroczy',
    test: ({ w, b }) => has(w, 'c4', 'e4') && !onFile(w, 'd') && onFile(b, 'd') && !onFile(b, 'c'),
  },
  { id: 'stonewall', test: ({ w }) => has(w, 'c3', 'd4', 'e3', 'f4') },
  { id: 'advance-chain', test: ({ w, b }) => has(w, 'd4', 'e5') && has(b, 'd5') },
  { id: 'kid-chain', test: ({ w, b }) => has(w, 'd5', 'e4') && has(b, 'd6', 'e5') },
  { id: 'benoni', test: ({ w, b }) => has(w, 'd5') && has(b, 'c5', 'd6') && !onFile(b, 'e') },
  {
    id: 'big-center',
    test: ({ w, b }) => has(w, 'd4', 'e4') && !onFile(w, 'c') && !onFile(b, 'd'),
  },
  // Sicilian family: owner is the Sicilian side (seen here as White after the flip):
  // no c-pawn, d-pawn on d3 (=d6), other side has e5 (=e4) and no d-pawn.
  {
    id: 'sicilian-dragon',
    test: ({ w, b }) => !onFile(w, 'c') && has(w, 'd3', 'g3') && has(b, 'e5') && !onFile(b, 'd'),
  },
  {
    id: 'sicilian-scheveningen',
    test: ({ w, b }) => !onFile(w, 'c') && has(w, 'd3', 'e3') && has(b, 'e5') && !onFile(b, 'd'),
  },
  {
    id: 'sicilian-najdorf',
    test: ({ w, b }) => !onFile(w, 'c') && has(w, 'd3', 'e4') && has(b, 'e5') && !onFile(b, 'd'),
  },
  {
    id: 'sicilian-other',
    test: ({ w, b }) => !onFile(w, 'c') && has(w, 'd3') && has(b, 'e5') && !onFile(b, 'd'),
  },
];

export interface StructureHit {
  id: StructureId;
  owner: 'w' | 'b' | null;
}

export function classifyPawnStructure(fen: string): StructureHit {
  const board = readPawns(fen);
  const flipped = flip(board);
  for (const rule of OWNED_RULES) {
    if (rule.test(board)) return { id: rule.id, owner: 'w' };
    if (rule.test(flipped)) return { id: rule.id, owner: 'b' };
  }

  const { w, b } = board;
  if (has(w, 'e4') && has(b, 'e5') && (onFile(w, 'd') || onFile(b, 'd'))) {
    const wd = rankOf(w, 'd');
    const bd = rankOf(b, 'd');
    if (wd.every((r) => r <= 3) && bd.every((r) => r >= 6)) return { id: 'closed-e4e5', owner: null };
  }
  if (!onFile(w, 'd') && !onFile(w, 'e') && !onFile(b, 'd') && !onFile(b, 'e')) {
    return { id: 'open-center', owner: null };
  }
  const mirroredBlack = [...flipped.w].sort().join(',');
  if (w.size > 0 && [...w].sort().join(',') === mirroredBlack) return { id: 'symmetrical', owner: null };
  return { id: 'other', owner: null };
}

/**
 * The structure that defines a game's middlegame: the first non-"other" structure held for
 * `minRun` consecutive positions between `fromPly` and `toPly` (positions after each ply).
 */
export function classifyGameStructure(
  fensAfterPly: string[],
  fromPly = 12,
  toPly = 60,
  minRun = 4
): StructureHit {
  let runKey = '';
  let runLen = 0;
  let runHit: StructureHit = { id: 'other', owner: null };
  const end = Math.min(toPly, fensAfterPly.length);
  for (let i = Math.min(fromPly, Math.max(0, end - 1)); i < end; i++) {
    const hit = classifyPawnStructure(fensAfterPly[i]);
    const key = `${hit.id}:${hit.owner ?? '-'}`;
    if (key === runKey) {
      runLen++;
    } else {
      runKey = key;
      runLen = 1;
      runHit = hit;
    }
    if (runHit.id !== 'other' && runLen >= minRun) return runHit;
  }
  return { id: 'other', owner: null };
}
