import type { CourseSpec } from '../types';

const spec: CourseSpec = {
  "id": "course_qid",
  "title": "Queen's Indian Defence",
  "color": "black",
  "root": [
    "d4",
    "Nf6",
    "c4",
    "e6",
    "Nf3",
    "b6"
  ],
  "description": "Control e4 from b7 instead of fighting for d5 with pawns: a solid, flexible answer to 3.Nf3.",
  "summary": "Against 4.g3 you hit c4 with ...Ba6. Against the Petrosian 4.a3 the bishop goes to b7 and ...d5 follows. Against 4.Nc3 you pin with ...Bb4, Nimzo-style. Lines follow master practice.",
  "params": {
    "minReach": 0.004,
    "minMoveGames": 10,
    "minGames": 30,
    "maxPly": 22,
    "chapterPly": 12,
    "minChapterLines": 4
  },
  "choices": {
    "d4 Nf6 c4 e6 Nf3 b6 g3": "Ba6",
    "d4 Nf6 c4 e6 Nf3 b6 a3": "Bb7",
    "d4 Nf6 c4 e6 Nf3 b6 Nc3": "Bb4",
    "d4 Nf6 c4 e6 Nf3 b6 e3": "Bb7"
  },
  "ideas": {
    "d4 Nf6 c4 e6 Nf3 b6": "The Queen's Indian controls e4 from b7. Black aims for ...Bb7, ...Be7, ...O-O and ...d5 or ...c5.",
    "d4 Nf6 c4 e6 Nf3 b6 g3 Ba6": "Hit c4 so White must defend it with b3, Qa4 or Qc2; then ...Bb4+ and ...c6 with ...d5.",
    "d4 Nf6 c4 e6 Nf3 b6 a3 Bb7": "Against the Petrosian, ...d5 and ...Be7, or ...Ne4 to control e4.",
    "d4 Nf6 c4 e6 Nf3 b6 Nc3 Bb4": "Pin the knight as in the Nimzo-Indian: ...Bb7, ...O-O and ...Bxc3 when it damages White's pawns."
  }
};
export default spec;
