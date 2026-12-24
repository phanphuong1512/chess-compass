import { Chess, type Square } from 'chess.js';
import { buildGuide, type GuidedLesson, type Row } from '@/lib/lessons/guided';
import { GAMES } from './games';
import { INDIAN } from './indian';
import { LOCKED } from './locked';
import { QUEENS_PAWN } from './queensPawn';
import { SICILIAN } from './sicilian';
import type { Pair, Part, PawnStructure, StructureSectionId } from './types';

export const STRUCTURE_SECTIONS: Array<{ id: StructureSectionId; title: Pair }> = [
  { id: 'queens-pawn', title: ['Queen’s pawn structures', 'Cấu trúc từ khai cuộc Tốt Hậu'] },
  { id: 'sicilian', title: ['Sicilian structures', 'Cấu trúc Sicilian'] },
  { id: 'indian', title: ['Benoni and King’s Indian', 'Benoni và Ấn Độ Vua'] },
  { id: 'locked', title: ['French, Spanish and Nimzo', 'Pháp, Tây Ban Nha và Nimzo'] },
];

export const STRUCTURES: PawnStructure[] = [...QUEENS_PAWN, ...SICILIAN, ...INDIAN, ...LOCKED];

export function structureById(id: string): PawnStructure | undefined {
  return STRUCTURES.find((s) => s.id === id);
}


/** The bare pawns with both kings castled short. */
export function skeletonFen(s: Pick<PawnStructure, 'white' | 'black'>): string {
  const board = new Chess();
  board.clear();
  board.put({ type: 'k', color: 'w' }, 'g1');
  board.put({ type: 'k', color: 'b' }, 'g8');
  for (const sq of s.white.split(' ')) board.put({ type: 'p', color: 'w' }, sq as Square);
  for (const sq of s.black.split(' ')) board.put({ type: 'p', color: 'b' }, sq as Square);
  return board.fen();
}

/** The rows of one stretch of a game: its position, then each move of the learner with the reply played. */
function partRows(part: Part): Row[] {
  const moves = GAMES[part.game].moves.split(' ');
  const start = (parseInt(part.at, 10) - 1) * 2 + (part.at.endsWith('b') ? 1 : 0);
  const board = new Chess();
  for (const m of moves.slice(0, start)) board.move(m);
  return [
    [board.fen(), ...part.scene],
    ...part.notes.map((note, i): Row => {
      const at = start + i * 2;
      return [moves[at], i < part.notes.length - 1 ? moves[at + 1] : '', ...note];
    }),
  ];
}

const cache = new Map<string, GuidedLesson>();

function lesson(key: string, parts: Part[], takeaway: Pair): GuidedLesson {
  let hit = cache.get(key);
  if (!hit) {
    hit = buildGuide(new Chess().fen(), { rows: parts.flatMap(partRows), takeaway });
    cache.set(key, hit);
  }
  return hit;
}

export const modelLesson = (s: PawnStructure) => lesson(`${s.id}/model`, s.model, s.takeaway);
export const practiceLesson = (s: PawnStructure) => lesson(`${s.id}/practice`, s.practice, s.takeaway);

/** "Adams – Doettling, 2002" */
export function gameLabel(part: Part): string {
  const g = GAMES[part.game];
  return `${g.white} – ${g.black}, ${g.year}`;
}

