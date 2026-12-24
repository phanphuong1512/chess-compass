import { buildGuide, type GuidedLesson, type Script } from '@/lib/lessons/guided';
import type { EndgamePosition } from '../catalog';
import { MINOR_GUIDES } from './minor';
import { PAWN_GUIDES } from './pawns';
import { PIECE_GUIDES } from './pieces';
import { ROOK_GUIDES } from './rooks';

export const ENDGAME_GUIDES: Record<string, Script> = { ...PIECE_GUIDES, ...MINOR_GUIDES, ...PAWN_GUIDES, ...ROOK_GUIDES };

/** The walk-through played before the drill of one position. */
export function guideFor(position: EndgamePosition): GuidedLesson {
  return buildGuide(position.fen, ENDGAME_GUIDES[position.id]);
}
