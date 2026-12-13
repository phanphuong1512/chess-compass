import type { CourseSpec } from '../types';

// Slav Defence. The Semi-Slav (4.Nc3 e6) is a system of this book, not a book of its own.
const spec: CourseSpec = {
  "id": "course_slav",
  "title": "Slav Defence",
  "color": "black",
  "root": [
    "d4",
    "d5",
    "c4",
    "c6"
  ],
  "description": "Defend d5 with the c-pawn and keep the c8-bishop free: solid like the QGD, without the problem bishop. The Semi-Slav is a chapter of the same book.",
  "summary": "After 4.Nc3 you have two systems. In the main Slav you take on c4 and develop the bishop to f5 after a4. In the Semi-Slav (4...e6) you build an unbreakable centre: the Meran ...dxc4 and ...b5 against e3, the Moscow ...h6 against Bg5. Against the quiet e3 the bishop comes out before ...e6, and against the Exchange Slav you copy White's development carefully.",
  "params": {
    "minReach": 0.004,
    "minMoveGames": 10,
    "minGames": 30,
    "maxPly": 22,
    "chapterPly": 12,
    "minChapterLines": 4
  },
  "choices": {
    "d4 d5 c4 c6 Nf3": "Nf6",
    "d4 d5 c4 c6 Nf3 Nf6 Nc3 dxc4 a4": "Bf5",
    "d4 d5 c4 c6 cxd5": "cxd5",
    "d4 d5 c4 c6 Nc3": "Nf6",
    "d4 d5 c4 c6 Nf3 Nf6 e3": "Bf5",
    "d4 d5 c4 c6 Nf3 Nf6 Nc3 e6 e3": "Nbd7",
    "d4 d5 c4 c6 Nf3 Nf6 Nc3 e6 Bg5": "h6",
    "d4 d5 c4 c6 Nf3 Nf6 Nc3 e6 e3 Nbd7 Bd3": "dxc4"
  },
  "ideas": {
    "d4 d5 c4 c6": "The Slav defends d5 with the c-pawn and keeps the c8-bishop free for f5 or g4.",
    "d4 d5 c4 c6 Nf3 Nf6 Nc3 dxc4": "Take the pawn. White spends a tempo on a4 to stop ...b5, and the bishop comes to f5.",
    "d4 d5 c4 c6 Nf3 Nf6 Nc3 dxc4 a4 Bf5": "The main line: ...e6, ...Bb4 and ...O-O. White wins the pawn back with e3 and Bxc4, or with Ne5 and f3.",
    "d4 d5 c4 c6 Nf3 Nf6 e3 Bf5": "Against the quiet e3, the bishop gets out before ...e6. If Nh4, ...Bg6 or ...Be4 keeps it.",
    "d4 d5 c4 c6 cxd5 cxd5": "The Exchange Slav: symmetrical. ...Nc6, ...Nf6 and ...Bf5 copy White's development; careful, White has the extra tempo.",
    "d4 d5 c4 c6 Nf3 Nf6 Nc3 e6": "The Semi-Slav: ...c6 and ...e6 make an unbreakable centre, with ...dxc4 and ...b5 ready.",
    "d4 d5 c4 c6 Nf3 Nf6 Nc3 e6 e3 Nbd7 Bd3 dxc4": "The Meran: after Bxc4, ...b5 gains time, then ...Bb7, ...a6 and ...c5 free the game.",
    "d4 d5 c4 c6 Nf3 Nf6 Nc3 e6 Bg5 h6": "The Moscow: ask the bishop. After Bxf6 Qxf6 Black has the bishop pair; after Bh4, ...dxc4 and ...g5 lead to sharp play."
  },
  "systems": {
    "d4 d5 c4 c6 Nf3 Nf6 Nc3": [
      "dxc4",
      "e6"
    ]
  }
};
export default spec;
