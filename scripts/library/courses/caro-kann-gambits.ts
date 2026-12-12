import type { CourseSpec } from '../types';

const spec: CourseSpec = {
  "id": "course_caro_kann_gambits",
  "title": "Caro-Kann: Ng5 Attacks and the Alien Gambit",
  "color": "white",
  "root": [
    "e4",
    "c6",
    "d4",
    "d5",
    "Nc3",
    "dxe4",
    "Nxe4"
  ],
  "allowDubious": true,
  "description": "Knight sacrifices against the Caro-Kann: Ng5 and a piece thrown at f7 or e6. Surprise weapons for fast games.",
  "summary": "After 4.Nxe4 the knight jumps to g5 against all three main moves. Against 4...Nf6 the Alien Gambit sacrifices on f7; against 4...Bf5 it eyes e6 and f7 and Black must defend accurately; against 4...Nd7 Ng5 is a respected main line. The sacrifice is objectively dubious: masters almost never play them, so Black's replies come from the engine, and you see the best defence as well as the traps.",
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
  "include": {
    "e4 c6 d4 d5 Nc3 dxe4 Nxe4 Nf6 Ng5": ["h6"]
  },
  "choices": {
    "e4 c6 d4 d5 Nc3 dxe4 Nxe4 Nf6": "Ng5",
    "e4 c6 d4 d5 Nc3 dxe4 Nxe4 Nf6 Ng5 h6": "Nxf7",
    "e4 c6 d4 d5 Nc3 dxe4 Nxe4 Bf5": "Ng5",
    "e4 c6 d4 d5 Nc3 dxe4 Nxe4 Nd7": "Ng5"
  },
  "ideas": {
    "e4 c6 d4 d5 Nc3 dxe4 Nxe4 Nf6 Ng5": "The knight goes to g5 instead of trading. After ...h6 the Alien Gambit sacrifices it on f7.",
    "e4 c6 d4 d5 Nc3 dxe4 Nxe4 Nf6 Ng5 h6 Nxf7": "The Alien Gambit: after ...Kxf7 Black's king is in the open and White plays Bc4+, Nf3 and Ne5 or Qe2. Objectively unsound; it works on the clock.",
    "e4 c6 d4 d5 Nc3 dxe4 Nxe4 Bf5 Ng5": "Against 4...Bf5 the knight goes to g5 too, eyeing e6 and f7. Black's calm ...e6 and ...Nf6 are the best answers; after ...h6 the knight drops back to f3 and White plays for a small space edge.",
    "e4 c6 d4 d5 Nc3 dxe4 Nxe4 Nd7 Ng5": "Against 4...Nd7 the same jump is a sound main line: Bd3 and N1f3 follow, and Black must not play ...Ngf6? allowing Ne6."
  }
};
export default spec;
