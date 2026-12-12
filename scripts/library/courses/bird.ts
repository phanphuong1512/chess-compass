import type { CourseSpec } from '../types';

const spec: CourseSpec = {
  "id": "course_bird",
  "title": "Bird Opening",
  "color": "white",
  "root": [
    "f4"
  ],
  "description": "1.f4 grabs e5: a Dutch Defence with colours reversed and an extra tempo for the kingside attack.",
  "summary": "White builds Nf3 with g3 and Bg2 (Leningrad style) or e3, b3 and Bb2. Against From's Gambit 1...e5 you take the pawn and know the ...Qh4+ and ...g5 tricks. Other first moves are covered as masters meet them.",
  "params": {
    "minReach": 0.006,
    "minMoveGames": 10,
    "minGames": 30,
    "maxPly": 22,
    "chapterPly": 12,
    "minChapterLines": 4
  },
  "choices": {
    "f4 d5": "Nf3",
    "f4 Nf6": "Nf3",
    "f4 e5": "fxe5",
    "f4 g6": "Nf3"
  },
  "ideas": {
    "f4": "The Bird grabs e5, like a Dutch with an extra tempo. White builds Nf3 and g3 or e3 and b3, then attacks on the kingside.",
    "f4 e5 fxe5": "From's Gambit: take it. After ...d6 exd6 Bxd6 Black has active pieces; Nf3 next stops ...Qh4+ and the ...g5 ideas.",
    "f4 d5 Nf3": "Leningrad style with g3, Bg2, O-O and d3, or a Stonewall with e3, b3 and Bb2."
  }
};
export default spec;
