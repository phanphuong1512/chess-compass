import type { CourseSpec } from '../types';

const spec: CourseSpec = {
  "id": "course_vs_kid_grunfeld",
  "title": "White vs King's Indian and Grünfeld",
  "color": "white",
  "root": [
    "d4",
    "Nf6",
    "c4",
    "g6"
  ],
  "description": "Take the full centre: the Classical against the King's Indian and the Exchange against the Grünfeld.",
  "summary": "After 3.Nc3 Black chooses: 3...Bg7 and ...d6 (King's Indian) or 3...d5 (Grünfeld). Against the King's Indian you play e4, Nf3, Be2 and O-O and fight on the queenside. Against the Grünfeld you take on d5, play e4 and keep the big centre safe from ...c5 and ...Bg7.",
  "params": {
    "minReach": 0.004,
    "minMoveGames": 10,
    "minGames": 30,
    "maxPly": 22,
    "chapterPly": 12,
    "minChapterLines": 4
  },
  "choices": {
    "d4 Nf6 c4 g6": "Nc3",
    "d4 Nf6 c4 g6 Nc3 Bg7": "e4",
    "d4 Nf6 c4 g6 Nc3 d5": "cxd5",
    "d4 Nf6 c4 g6 Nc3 d5 cxd5 Nxd5": "e4",
    "d4 Nf6 c4 g6 Nc3 Bg7 e4 d6": "Nf3"
  },
  "ideas": {
    "d4 Nf6 c4 g6 Nc3": "Both defences let White build a centre and then hit it. Nc3 keeps e4 in view.",
    "d4 Nf6 c4 g6 Nc3 Bg7 e4": "Against the King's Indian, take the full centre; Nf3, Be2 and O-O is the Classical set-up.",
    "d4 Nf6 c4 g6 Nc3 Bg7 e4 d6 Nf3": "The Classical: after ...O-O Be2 e5 O-O, White plays on the queenside with b4 and c5, or d5 and Ne1-d3.",
    "d4 Nf6 c4 g6 Nc3 d5 cxd5": "Against the Grünfeld, the Exchange Variation: take on d5, then e4 builds a big centre for Black to attack with ...c5 and ...Bg7.",
    "d4 Nf6 c4 g6 Nc3 d5 cxd5 Nxd5 e4": "The knight must move. After ...Nxc3 bxc3 the c3- and d4-pawns hold the centre; Bc4 and Ne2, or Nf3 and Be3, follow."
  }
};
export default spec;
