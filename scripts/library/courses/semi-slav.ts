import type { CourseSpec } from '../types';

const spec: CourseSpec = {
  "id": "course_semi_slav",
  "title": "Semi-Slav Defence",
  "color": "black",
  "root": [
    "d4",
    "d5",
    "c4",
    "c6",
    "Nf3",
    "Nf6",
    "Nc3",
    "e6"
  ],
  "description": "...c6 and ...e6 make an unbreakable centre, with ...dxc4 and ...b5 ready to win queenside space.",
  "summary": "Against 5.e3 you play ...Nbd7 and the Meran ...dxc4 and ...b5. Against 5.Bg5 you choose the Moscow ...h6. Other fifth moves are covered as masters meet them.",
  "params": {
    "minReach": 0.004,
    "minMoveGames": 10,
    "minGames": 30,
    "maxPly": 22,
    "chapterPly": 12,
    "minChapterLines": 4
  },
  "choices": {
    "d4 d5 c4 c6 Nf3 Nf6 Nc3 e6 e3": "Nbd7",
    "d4 d5 c4 c6 Nf3 Nf6 Nc3 e6 Bg5": "h6",
    "d4 d5 c4 c6 Nf3 Nf6 Nc3 e6 e3 Nbd7 Bd3": "dxc4"
  },
  "ideas": {
    "d4 d5 c4 c6 Nf3 Nf6 Nc3 e6": "The Semi-Slav: ...c6 and ...e6 make an unbreakable centre, with ...dxc4 and ...b5 ready.",
    "d4 d5 c4 c6 Nf3 Nf6 Nc3 e6 e3 Nbd7 Bd3 dxc4": "The Meran: after Bxc4, ...b5 gains time, then ...Bb7, ...a6 and ...c5 free the game.",
    "d4 d5 c4 c6 Nf3 Nf6 Nc3 e6 Bg5 h6": "The Moscow: ask the bishop. After Bxf6 Qxf6 Black has the bishop pair; after Bh4, ...dxc4 and ...g5 lead to sharp play."
  }
};
export default spec;
