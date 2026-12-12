import type { CourseSpec } from '../types';

const spec: CourseSpec = {
  "id": "course_danish_gambit",
  "title": "Danish Gambit",
  "color": "white",
  "root": [
    "e4",
    "e5",
    "d4",
    "exd4",
    "c3"
  ],
  "description": "Give one or two pawns for development: both bishops rake the black king.",
  "summary": "After ...dxc3 Bc4 and ...cxb2 Bxb2, White's bishops point at f7 and g7 for two pawns. The course shows Black's best defences, the early ...d5 that returns the pawn, so you know where the gambit stands. Masters rarely play it, so where their games run out the engine supplies Black's best replies.",
  "params": {
    "minReach": 0.004,
    "minMoveGames": 8,
    "minGames": 25,
    "maxPly": 18,
    "chapterPly": 12,
    "minChapterLines": 3,
    "engineReplies": {
      "count": 2,
      "withinCp": 30
    }
  },
  "choices": {
    "e4 e5 d4 exd4 c3 dxc3": "Bc4"
  },
  "ideas": {
    "e4 e5 d4 exd4 c3": "The Danish offers pawns for time. If Black takes twice, Bc4 and Bxb2 aim both bishops at f7 and g7.",
    "e4 e5 d4 exd4 c3 dxc3 Bc4": "Develop first. After ...cxb2 Bxb2 White has two pawns less but huge activity; Black must return material with ...d5 at the right moment.",
    "e4 e5 d4 exd4 c3 d5": "The best defence gives the pawn back at once. exd5 keeps the game open; White should expect equality, not an attack."
  }
};
export default spec;
