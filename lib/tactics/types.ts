import type { Text } from '@/lib/lessons/guided';

export type TacticSectionId = 'fundamental' | 'advanced';

export type TacticId =
  | 'pin'
  | 'skewer'
  | 'fork'
  | 'discovered-attacks'
  | 'double-check'
  | 'overloaded-pieces'
  | 'zwischenzug'
  | 'x-ray'
  | 'zugzwang'
  | 'interference'
  | 'greek-gift'
  | 'deflection'
  | 'attraction'
  | 'under-promotion'
  | 'desperado'
  | 'counter-check'
  | 'undermining'
  | 'clearance';

export interface TacticExercise {
  id: string;
  /** Lichess puzzle rating; the five exercises of a topic go up in it. */
  rating: number;
  fen: string;
  setupMove?: { from: string; to: string };
  /** UCI moves alternating solver, opponent reply, solver, ... (odd length: 1, 3, or 5). */
  solution: string[];
  /** Optional accepted alternative winning first UCI move on 1-ply exercises. */
  altFirstMoves?: string[];
  /** What to look at before moving, without giving the move away. */
  look: Text;
  /** Why the line works, in this position. */
  why: Text;
}

export interface TacticTopic {
  id: TacticId;
  section: TacticSectionId;
  title: string;
  subtitle: string;
  concept: string;
  lichessAngle: string;
  exercises: TacticExercise[];
}

export interface TacticSection {
  id: TacticSectionId;
  title: string;
  subtitle: string;
}
