import type { CourseSpec } from '../types';

const spec: CourseSpec = {
  "id": "course_pirc",
  "title": "Pirc Defence",
  "color": "black",
  "root": [
    "e4",
    "d6",
    "d4",
    "Nf6",
    "Nc3",
    "g6"
  ],
  "description": "Let White build a centre, then strike at it from the flanks with ...Bg7, ...c5 or ...e5.",
  "summary": "Against the Austrian Attack 4.f4 you castle and strike with ...c5. Against the 150 Attack (Be3, Qd2) you often play ...c6 and ...b5 before castling. Against quiet lines with Nf3 and Be2 you castle and play ...c6 or ...e5.",
  "params": {
    "minReach": 0.004,
    "minMoveGames": 10,
    "minGames": 30,
    "maxPly": 22,
    "chapterPly": 12,
    "minChapterLines": 4
  },
  "choices": {
    "e4 d6 d4 Nf6 Nc3 g6 f4": "Bg7"
  },
  "ideas": {
    "e4 d6 d4 Nf6 Nc3 g6": "The Pirc lets White build a centre, then hits it from the flanks with ...Bg7, ...O-O and ...c5 or ...e5.",
    "e4 d6 d4 Nf6 Nc3 g6 f4 Bg7": "The Austrian Attack threatens e5. After Nf3 O-O, Black strikes with ...c5 or ...Na6 and ...c5.",
    "e4 d6 d4 Nf6 Nc3 g6 Be3": "The 150 Attack: Qd2, Bh6 and h4. Black often answers ...c6 and ...b5, playing on the queenside before castling."
  }
};
export default spec;
