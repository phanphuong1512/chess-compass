import type { CourseSpec } from '../types';

// London System. The Jobava London (Nc3 with Bf4) is a system of this book, not a book of its own.
const spec: CourseSpec = {
  "id": "course_london",
  "title": "London System",
  "color": "white",
  "root": [
    "d4"
  ],
  "description": "One set-up against almost everything: d4, Bf4, e3, Nf3, c3 and Bd3. Easy to learn, hard to crack. The aggressive Jobava London (Nc3 and Bf4) is a chapter of the same book.",
  "summary": "The dark-squared bishop goes to f4 before e3 shuts it in. Against 1...d5 and 1...Nf6 you have two systems: the classical 2.Bf4 with e3, Nf3, c3 and Bd3, or the Jobava 2.Nc3 and Bf4, with Nb5 hitting c7 and often f3, Qd2 and O-O-O. Against other first moves Nf3 comes first and the bishop follows. You learn the answers to ...c5 and ...Qb6, when to play Ne5 or h3, and how the e3-e4 break works.",
  "params": {
    "minReach": 0.004,
    "minMoveGames": 10,
    "minGames": 30,
    "maxPly": 22,
    "chapterPly": 12,
    "minChapterLines": 4
  },
  "choices": {
    "d4 e6": "Nf3",
    "d4 g6": "Nf3",
    "d4 d6": "Nf3",
    "d4 f5": "Nf3",
    "d4 d5 Bf4 Nf6": "e3",
    "d4 Nf6 Bf4 e6": "e3",
    "d4 Nf6 Bf4 d5": "e3",
    "d4 d5 Bf4 c5": "e3",
    "d4 d5 Nc3 Nf6": "Bf4",
    "d4 Nf6 Nc3 d5": "Bf4"
  },
  "ideas": {
    "d4 d5 Bf4": "The London. The bishop comes out before e3 closes it in; e3, Nf3, c3, Bd3 and Nbd2 follow in almost any order.",
    "d4 Nf6 Bf4": "Against 1...Nf6 the same bishop move. Black's most testing answers are ...c5 and ...d5 with ...Qb6 hitting b2.",
    "d4 d5 Bf4 c5 e3": "Hold d4 with e3 and c3. If ...Qb6, Nc3 or Qc1 keeps b2 safe; if ...cxd4, exd4 opens the e-file for the bishop on d3.",
    "d4 d5 Bf4 Nf6 e3": "The pyramid d4-e3-c3 is White's base. Plans: Ne5 backed by f4, or the e3-e4 break once the pieces are out.",
    "d4 e6 Nf3": "Nf3 first keeps the French-style move orders out; the bishop still goes to f4 next.",
    "d4 d5 Nc3": "The Jobava London. The knight blocks the c-pawn, but it eyes b5 and e4 and supports a quick e2-e4.",
    "d4 d5 Nc3 Nf6 Bf4": "Nb5 hitting c7 is the first threat; Black usually answers ...a6, ...e6 with ...Bd6, or ...c5. White follows with e3, or f3, Qd2 and O-O-O.",
    "d4 Nf6 Nc3": "Against 1...Nf6 the same knight move. After ...d5 the bishop goes to f4; after ...g6 or ...e6, e4 builds a classical centre."
  },
  "systems": {
    "d4 d5": [
      "Bf4",
      "Nc3"
    ],
    "d4 Nf6": [
      "Bf4",
      "Nc3"
    ]
  }
};
export default spec;
