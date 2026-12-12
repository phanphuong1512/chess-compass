import type { CourseSpec } from '../types';

const spec: CourseSpec = {
  "id": "course_grunfeld",
  "title": "Grünfeld Defence",
  "color": "black",
  "root": [
    "d4",
    "Nf6",
    "c4",
    "g6",
    "Nc3",
    "d5"
  ],
  "description": "Give White a big centre, then attack it with pieces and the ...c5 break. Dynamic and sharp.",
  "summary": "Against the Exchange Variation you trade on c3 and hit d4 with ...Bg7, ...c5, ...Nc6 and ...Qa5. Against Bf4 and the quiet Nf3 lines you castle and counter with ...c5 or ...dxc4. The g7-bishop is the key piece in every line.",
  "params": {
    "minReach": 0.004,
    "minMoveGames": 10,
    "minGames": 30,
    "maxPly": 22,
    "chapterPly": 12,
    "minChapterLines": 4
  },
  "choices": {
    "d4 Nf6 c4 g6 Nc3 d5 cxd5": "Nxd5",
    "d4 Nf6 c4 g6 Nc3 d5 cxd5 Nxd5 e4": "Nxc3",
    "d4 Nf6 c4 g6 Nc3 d5 cxd5 Nxd5 e4 Nxc3 bxc3": "Bg7",
    "d4 Nf6 c4 g6 Nc3 d5 Nf3": "Bg7",
    "d4 Nf6 c4 g6 Nc3 d5 Bf4": "Bg7"
  },
  "ideas": {
    "d4 Nf6 c4 g6 Nc3 d5": "The Grünfeld gives White a big centre, then attacks it with pieces and the ...c5 break. The g7-bishop is the key piece.",
    "d4 Nf6 c4 g6 Nc3 d5 cxd5 Nxd5 e4 Nxc3 bxc3 Bg7": "The Exchange Variation: ...c5, ...Nc6, ...Bg4 and ...Qa5 attack d4. White's centre looks big but needs constant care.",
    "d4 Nf6 c4 g6 Nc3 d5 Bf4 Bg7": "Against Bf4, ...O-O and ...c5. A pawn sacrifice for activity is often part of the deal.",
    "d4 Nf6 c4 g6 Nc3 d5 Nf3 Bg7": "Against quiet lines, ...O-O and then ...dxc4 or ...c6 to keep d5."
  }
};
export default spec;
