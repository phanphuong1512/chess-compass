import type { CourseSpec } from '../types';

const spec: CourseSpec = {
  "id": "course_reti",
  "title": "Réti Opening",
  "color": "white",
  "root": [
    "Nf3"
  ],
  "description": "1.Nf3 and c4: hit the centre from the side and keep every pawn structure open until Black commits.",
  "summary": "Against 1...d5 you play 2.c4 and follow with g3 and Bg2, pressing on d5 and the long diagonal. Against 1...Nf6 you choose a King's Indian Attack or Catalan-style set-up with g3. Lines follow master practice and stop where the structure is fixed.",
  "params": {
    "minReach": 0.005,
    "minMoveGames": 10,
    "minGames": 30,
    "maxPly": 22,
    "chapterPly": 12,
    "minChapterLines": 4
  },
  "choices": {
    "Nf3 d5": "c4",
    "Nf3 Nf6": "g3",
    "Nf3 d5 c4 e6": "g3",
    "Nf3 d5 c4 c6": "g3"
  },
  "ideas": {
    "Nf3": "1.Nf3 keeps every option. White waits to see Black's set-up before choosing a pawn centre.",
    "Nf3 d5 c4": "The Réti proper: the c-pawn hits d5 from the side. If Black holds with ...e6 or ...c6, g3 and Bg2 add pressure on the long diagonal.",
    "Nf3 Nf6 g3": "A flexible fianchetto: Bg2, O-O, then d3 and e4 (King's Indian Attack) or c4 and d4 (Catalan-like)."
  }
};
export default spec;
