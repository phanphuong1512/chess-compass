import type { CourseSpec } from '../types';

const spec: CourseSpec = {
  "id": "course_vs_scandi_alekhine_pirc",
  "title": "White vs Scandinavian, Alekhine and Pirc",
  "color": "white",
  "root": [
    "e4"
  ],
  "description": "One course for the rarer replies to 1.e4: 1...d5, 1...Nf6, 1...d6 and 1...g6.",
  "summary": "Against the Scandinavian you take on d5 and develop with tempo on the queen. Against the Alekhine you accept the space with e5, d4 and Nf3. Against the Pirc and Modern you play the 150 Attack with Be3, Qd2 and h4. 1...e5, 1...c5, 1...e6 and 1...c6 are left to their own courses.",
  "params": {
    "minReach": 0.0004,
    "minMoveGames": 15,
    "minGames": 40,
    "maxPly": 18,
    "chapterPly": 10,
    "minChapterLines": 4
  },
  "choices": {
    "e4 d5": "exd5",
    "e4 d5 exd5 Qxd5": "Nc3",
    "e4 d5 exd5 Nf6": "d4",
    "e4 Nf6": "e5",
    "e4 Nf6 e5 Nd5": "d4",
    "e4 Nf6 e5 Nd5 d4 d6": "Nf3",
    "e4 d6": "d4",
    "e4 d6 d4 Nf6": "Nc3",
    "e4 d6 d4 Nf6 Nc3 g6": "Be3",
    "e4 g6": "d4",
    "e4 g6 d4 Bg7": "Nc3"
  },
  "exclude": {
    "e4": [
      "e5",
      "c5",
      "e6",
      "c6",
      "Nc6",
      "b6",
      "a6"
    ]
  },
  "ideas": {
    "e4 d5 exd5": "Against the Scandinavian, take and develop with tempo on the queen: Nc3, d4 and Nf3.",
    "e4 d5 exd5 Qxd5 Nc3": "The queen must move again. After ...Qa5, White plays d4, Nf3 and Bc4 or Bd2 with a lead in development.",
    "e4 Nf6 e5": "Against the Alekhine, take the space Black offers: e5 chases the knight, and d4 and Nf3 build a solid centre.",
    "e4 Nf6 e5 Nd5 d4 d6 Nf3": "The Modern line: no overextension. Be2, O-O and c4 at the right moment.",
    "e4 d6 d4 Nf6 Nc3 g6 Be3": "Against the Pirc, the 150 Attack: Qd2, Bh6 and h4-h5 against the castled king.",
    "e4 g6 d4 Bg7 Nc3": "Against the Modern, the same plan: Be3, Qd2 and a quick kingside attack, with f3 or f4 in reserve."
  }
};
export default spec;
