import type { CourseSpec } from '../types';

const spec: CourseSpec = {
  "id": "course_stafford_gambit",
  "title": "Stafford Gambit",
  "color": "black",
  "root": [
    "e4",
    "e5",
    "Nf3",
    "Nf6",
    "Nxe5",
    "Nc6"
  ],
  "allowDubious": true,
  "description": "A pawn for development and traps against the Petrov's Nxe5. Unsound, but dangerous in fast games.",
  "summary": "After 4.Nxc6 dxc6 Black's queen and bishops come out fast with ...Bc5 and ...Ng4 aiming at f2. Masters almost never allow it, so White's replies come from the engine: you learn the traps and also the safest defences, which leave Black worse.",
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
  "ideas": {
    "e4 e5 Nf3 Nf6 Nxe5 Nc6": "The Stafford gives a pawn for quick development and traps. Objectively dubious; White's best is Nxc6 and calm development."
  }
};
export default spec;
