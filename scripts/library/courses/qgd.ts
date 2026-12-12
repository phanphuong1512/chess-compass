import type { CourseSpec } from '../types';

const spec: CourseSpec = {
  "id": "course_qgd",
  "title": "Queen's Gambit Declined",
  "color": "black",
  "root": [
    "d4",
    "d5",
    "c4",
    "e6"
  ],
  "description": "Hold d5 with ...e6: the most solid answer to 1.d4, played by world champions for a century.",
  "summary": "You develop ...Nf6, ...Be7 and ...O-O and free the game with ...c5 or ...e5. Against Bg5 you unpin calmly; against the Exchange Variation you know the Carlsbad structure and White's minority attack. Lines follow master practice.",
  "params": {
    "minReach": 0.004,
    "minMoveGames": 10,
    "minGames": 30,
    "maxPly": 22,
    "chapterPly": 12,
    "minChapterLines": 4
  },
  "choices": {
    "d4 d5 c4 e6 Nc3": "Nf6",
    "d4 d5 c4 e6 Nf3": "Nf6",
    "d4 d5 c4 e6 Nc3 Nf6 Bg5": "Be7",
    "d4 d5 c4 e6 Nc3 Nf6 cxd5": "exd5",
    "d4 d5 c4 e6 Nc3 Nf6 Nf3": "Be7",
    "d4 d5 c4 e6 Nc3 Nf6 Bg5 Be7 e3": "O-O"
  },
  "ideas": {
    "d4 d5 c4 e6": "The Queen's Gambit Declined holds d5 with ...e6. Black develops ...Nf6, ...Be7 and ...O-O, then frees the game with ...c5 or ...e5.",
    "d4 d5 c4 e6 Nc3 Nf6 Bg5 Be7": "Unpin calmly. ...O-O, ...h6 and ...b6 (Tartakower), or ...Nbd7 and ...c6.",
    "d4 d5 c4 e6 Nc3 Nf6 cxd5 exd5": "The Carlsbad structure: White plans the minority attack with b4-b5; Black plays for ...Ne4, ...f5 or a kingside attack.",
    "d4 d5 c4 e6 Nc3 Nf6 Nf3 Be7": "Keep the system: ...O-O, then ...Nbd7 and ...c5, or ...dxc4 and ...c5 to free the c8-bishop."
  }
};
export default spec;
