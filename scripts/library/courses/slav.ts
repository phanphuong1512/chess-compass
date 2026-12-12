import type { CourseSpec } from '../types';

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
  "description": "Defend d5 with the c-pawn and keep the c8-bishop free: solid like the QGD, without the problem bishop.",
  "summary": "In the main line you take on c4 and develop the bishop to f5 after a4. Against the quiet e3 the bishop comes out before ...e6. Against the Exchange Slav you copy White's development carefully. Lines follow master practice.",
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
    "d4 d5 c4 c6 Nf3 Nf6 Nc3": "dxc4",
    "d4 d5 c4 c6 Nf3 Nf6 Nc3 dxc4 a4": "Bf5",
    "d4 d5 c4 c6 cxd5": "cxd5",
    "d4 d5 c4 c6 Nc3": "Nf6",
    "d4 d5 c4 c6 Nf3 Nf6 e3": "Bf5"
  },
  "ideas": {
    "d4 d5 c4 c6": "The Slav defends d5 with the c-pawn and keeps the c8-bishop free for f5 or g4.",
    "d4 d5 c4 c6 Nf3 Nf6 Nc3 dxc4": "Take the pawn. White spends a tempo on a4 to stop ...b5, and the bishop comes to f5.",
    "d4 d5 c4 c6 Nf3 Nf6 Nc3 dxc4 a4 Bf5": "The main line: ...e6, ...Bb4 and ...O-O. White wins the pawn back with e3 and Bxc4, or with Ne5 and f3.",
    "d4 d5 c4 c6 Nf3 Nf6 e3 Bf5": "Against the quiet e3, the bishop gets out before ...e6. If Nh4, ...Bg6 or ...Be4 keeps it.",
    "d4 d5 c4 c6 cxd5 cxd5": "The Exchange Slav: symmetrical. ...Nc6, ...Nf6 and ...Bf5 copy White's development; careful, White has the extra tempo."
  }
};
export default spec;
