import type { CourseSpec } from '../types';

// Petrov's Defence. The Stafford Gambit (3.Nxe5 Nc6) is a system of this book, not a book of its own.
const spec: CourseSpec = {
  "id": "course_petrov",
  "title": "Petrov's Defence",
  "color": "black",
  "root": [
    "e4",
    "e5",
    "Nf3",
    "Nf6"
  ],
  "description": "Counterattack e4 instead of defending e5: solid, symmetrical and hard to beat. The Stafford Gambit is a chapter of the same book.",
  "summary": "Against 3.Nxe5 you first play ...d6, then take on e4 and develop ...d5, ...Bd6 and ...O-O. Against 3.d4 you take on e4 and hold the knight with ...d5. Other third moves are covered as masters meet them. A second system against 3.Nxe5 is the Stafford Gambit (3...Nc6): a pawn for quick development and traps, objectively dubious, so White's replies there come from the engine.",
  "params": {
    "minReach": 0.004,
    "minMoveGames": 10,
    "minGames": 30,
    "maxPly": 22,
    "chapterPly": 12,
    "minChapterLines": 4,
    "engineReplies": {
      "count": 2,
      "withinCp": 30
    }
  },
  "choices": {
    "e4 e5 Nf3 Nf6 Nxe5 d6 Nf3": "Nxe4",
    "e4 e5 Nf3 Nf6 d4": "Nxe4"
  },
  "ideas": {
    "e4 e5 Nf3 Nf6": "The Petrov counterattacks e4 instead of defending e5. Solid and symmetrical: a favourite of players who want safety with chances.",
    "e4 e5 Nf3 Nf6 Nxe5 d6": "Do not take on e4 at once: ...Nxe4 runs into Qe2. First ...d6 chases the knight, then ...Nxe4.",
    "e4 e5 Nf3 Nf6 Nxe5 d6 Nf3 Nxe4": "Material is level. Black develops ...d5, ...Bd6 and ...O-O, keeping the knight on e4 while it is safe.",
    "e4 e5 Nf3 Nf6 d4 Nxe4": "Against 3.d4, take on e4. After Bd3, ...d5 holds the knight and Black develops freely.",
    "e4 e5 Nf3 Nf6 Nxe5 Nc6": "The Stafford gives a pawn for quick development and traps. Objectively dubious; White's best is Nxc6 and calm development."
  },
  "systems": {
    "e4 e5 Nf3 Nf6 Nxe5": [
      "d6",
      "Nc6"
    ]
  },
  "allowDubious": true
};
export default spec;
