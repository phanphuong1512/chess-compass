import type { CourseSpec } from '../types';

const spec: CourseSpec = {
  "id": "course_french",
  "title": "French Defence",
  "color": "black",
  "root": [
    "e4",
    "e6"
  ],
  "description": "...e6 and ...d5: a rock-solid centre and counterplay against White's pawn chain.",
  "summary": "Against the Advance you hit the chain with ...c5, ...Nc6 and ...Qb6. Against 3.Nc3 you play the Classical ...Nf6, and against the Tarrasch 3.Nd2 you strike with ...c5 at once. The Exchange Variation leaves a symmetrical, open game where your light-squared bishop is free.",
  "params": {
    "minReach": 0.004,
    "minMoveGames": 10,
    "minGames": 30,
    "maxPly": 22,
    "chapterPly": 12,
    "minChapterLines": 4
  },
  "choices": {
    "e4 e6 d4": "d5",
    "e4 e6 d4 d5 Nc3": "Nf6",
    "e4 e6 d4 d5 Nd2": "c5",
    "e4 e6 d4 d5 e5": "c5",
    "e4 e6 d4 d5 exd5": "exd5",
    "e4 e6 d4 d5 Nc3 Nf6 Bg5": "Be7",
    "e4 e6 d4 d5 Nc3 Nf6 e5": "Nfd7",
    "e4 e6 d4 d5 e5 c5 c3": "Nc6"
  },
  "ideas": {
    "e4 e6": "The French: ...d5 next challenges e4 with the e-pawn behind it. The price is a shut-in c8-bishop; the reward is a very solid structure.",
    "e4 e6 d4 d5 e5 c5": "Against the Advance, hit the chain at its base: ...c5, ...Nc6 and ...Qb6 all target d4.",
    "e4 e6 d4 d5 Nd2 c5": "Against the Tarrasch, ...c5 at once. After exd5 exd5 Black may get an isolated d-pawn but free piece play.",
    "e4 e6 d4 d5 Nc3 Nf6": "The Classical: the knight attacks e4. White chooses Bg5 or e5.",
    "e4 e6 d4 d5 Nc3 Nf6 e5 Nfd7": "The Steinitz: ...c5, ...Nc6 and ...Qb6 attack d4, while White supports it with f4 and Nf3.",
    "e4 e6 d4 d5 exd5 exd5": "The Exchange French: symmetrical, with the e-file open. ...Bd6, ...Nf6 and ...O-O, and the c8-bishop is free now."
  }
};
export default spec;
