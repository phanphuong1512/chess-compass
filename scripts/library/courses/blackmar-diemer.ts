import type { CourseSpec } from '../types';

const spec: CourseSpec = {
  "id": "course_blackmar_diemer",
  "title": "Blackmar-Diemer Gambit",
  "color": "white",
  "root": [
    "d4",
    "d5",
    "e4"
  ],
  "allowDubious": true,
  "description": "Give the e-pawn, then the f-pawn: open the f-file and attack before Black is developed.",
  "summary": "After 2...dxe4 Nc3 Nf6 f3 White offers a second pawn; after ...exf3 Nxf3 White has the f-file, Bd3, O-O and Ne5. If Black declines with ...e6 or ...c6 the game turns into a French or a Caro-Kann. Where masters' games run out, the engine supplies Black's best defences.",
  "params": {
    "minReach": 0.004,
    "minMoveGames": 8,
    "minGames": 25,
    "maxPly": 18,
    "chapterPly": 12,
    "minChapterLines": 3,
    "engineReplies": {
      "count": 2,
      "withinCp": 30
    }
  },
  "choices": {
    "d4 d5 e4 dxe4": "Nc3",
    "d4 d5 e4 dxe4 Nc3 Nf6": "f3"
  },
  "ideas": {
    "d4 d5 e4": "The Blackmar-Diemer offers the e-pawn so that f3 can open the f-file: development and attack for a pawn.",
    "d4 d5 e4 dxe4 Nc3 Nf6 f3": "Offer the second pawn. After ...exf3 Nxf3, White has a big lead in development, the f-file and ideas of Bd3, O-O and Ne5."
  }
};
export default spec;
