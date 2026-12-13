import type { CourseSpec } from '../types';

// White vs Caro-Kann. The Ng5 attacks and the Alien Gambit (3.Nc3) are a system of this book, not a book of their own.
const spec: CourseSpec = {
  "id": "course_vs_caro_kann",
  "title": "White vs Caro-Kann",
  "color": "white",
  "root": [
    "e4",
    "c6"
  ],
  "description": "Two ways to meet the Caro-Kann: the Advance Variation, and 3.Nc3 with Ng5 attacks and the Alien Gambit.",
  "summary": "After 2.d4 d5 you have two systems. With 3.e5 you grab space: against ...Bf5 the Short system (Nf3, Be2, O-O, c3), against ...c5 you take on c5 and keep the pawn. With 3.Nc3 dxe4 4.Nxe4 the knight jumps to g5: a sound main line against 4...Nd7, pressure on e6 and f7 against 4...Bf5, and the Alien Gambit sacrifice on f7 against 4...Nf6 ...h6. The sacrifice is objectively dubious, so Black's replies there come from the engine.",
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
    "e4 c6": "d4",
    "e4 c6 d4 d5 e5 Bf5": "Nf3",
    "e4 c6 d4 d5 e5 c5": "dxc5",
    "e4 c6 d4 d5 Nc3 dxe4 Nxe4 Nf6": "Ng5",
    "e4 c6 d4 d5 Nc3 dxe4 Nxe4 Nf6 Ng5 h6": "Nxf7",
    "e4 c6 d4 d5 Nc3 dxe4 Nxe4 Bf5": "Ng5",
    "e4 c6 d4 d5 Nc3 dxe4 Nxe4 Nd7": "Ng5"
  },
  "ideas": {
    "e4 c6 d4 d5 e5": "Advance Variation. White grabs space and keeps the black knight off f6; Black answers ...Bf5 and ...e6, or ...c5 at once.",
    "e4 c6 d4 d5 e5 Bf5 Nf3": "The Short system: Nf3, Be2, O-O and c3 or Nbd2-b3. Quiet, but Black's ...c5 break needs care.",
    "e4 c6 d4 d5 e5 c5 dxc5": "Take on c5. The pawn is hard for Black to win back cleanly, and Nf3, Be3 or Bb5+ help keep it.",
    "e4 c6 d4 d5 Nc3 dxe4 Nxe4 Nf6 Ng5": "The knight goes to g5 instead of trading. After ...h6 the Alien Gambit sacrifices it on f7.",
    "e4 c6 d4 d5 Nc3 dxe4 Nxe4 Nf6 Ng5 h6 Nxf7": "The Alien Gambit: after ...Kxf7 Black's king is in the open and White plays Bc4+, Nf3 and Ne5 or Qe2. Objectively unsound; it works on the clock.",
    "e4 c6 d4 d5 Nc3 dxe4 Nxe4 Bf5 Ng5": "Against 4...Bf5 the knight goes to g5 too, eyeing e6 and f7. Black's calm ...e6 and ...Nf6 are the best answers; after ...h6 the knight drops back to f3 and White plays for a small space edge.",
    "e4 c6 d4 d5 Nc3 dxe4 Nxe4 Nd7 Ng5": "Against 4...Nd7 the same jump is a sound main line: Bd3 and N1f3 follow, and Black must not play ...Ngf6? allowing Ne6."
  },
  "include": {
    "e4 c6 d4 d5 Nc3 dxe4 Nxe4 Nf6 Ng5": [
      "h6"
    ]
  },
  "systems": {
    "e4 c6 d4 d5": [
      "e5",
      "Nc3"
    ]
  },
  "allowDubious": true
};
export default spec;
