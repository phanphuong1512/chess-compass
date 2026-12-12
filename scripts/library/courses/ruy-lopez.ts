import type { CourseSpec } from '../types';

const spec: CourseSpec = {
  "id": "course_ruy_lopez",
  "title": "Ruy Lopez",
  "color": "white",
  "root": [
    "e4",
    "e5",
    "Nf3",
    "Nc6",
    "Bb5"
  ],
  "description": "The Spanish: centuries of top-level practice, slow pressure on e5 and a rich middlegame.",
  "summary": "Against 3...a6 you keep the bishop with Ba4, castle and play Re1, c3 and d4: the Closed Spanish. Against the Berlin 3...Nf6 you castle and meet ...Nxe4 with Re1. Other third moves are covered as masters meet them. Lines stop where the middlegame plan is clear.",
  "params": {
    "minReach": 0.007,
    "minMoveGames": 15,
    "minGames": 40,
    "maxPly": 20,
    "chapterPly": 14,
    "minChapterLines": 5
  },
  "choices": {
    "e4 e5 Nf3 Nc6 Bb5 a6": "Ba4",
    "e4 e5 Nf3 Nc6 Bb5 a6 Ba4 Nf6": "O-O",
    "e4 e5 Nf3 Nc6 Bb5 Nf6": "O-O",
    "e4 e5 Nf3 Nc6 Bb5 Nf6 O-O Nxe4": "Re1",
    "e4 e5 Nf3 Nc6 Bb5 a6 Ba4 Nf6 O-O Be7": "Re1"
  },
  "ideas": {
    "e4 e5 Nf3 Nc6 Bb5": "The bishop hits the knight that defends e5. Bxc6 and Nxe5 is not a threat yet, because ...Qd4 wins the pawn back, but the pressure grows once White castles and plays d4.",
    "e4 e5 Nf3 Nc6 Bb5 a6 Ba4": "Keep the bishop. It goes to b3 and later c2, still aiming at Black's kingside.",
    "e4 e5 Nf3 Nc6 Bb5 a6 Ba4 Nf6 O-O": "Castle first: e4 is not really hanging, since ...Nxe4 runs into Re1 and d4 (the Open Spanish).",
    "e4 e5 Nf3 Nc6 Bb5 a6 Ba4 Nf6 O-O Be7 Re1": "Protect e4, so Bxc6 and Nxe5 becomes a real threat. After ...b5 Bb3 and c3 prepare d4: the Closed Spanish plan.",
    "e4 e5 Nf3 Nc6 Bb5 Nf6 O-O": "Against the Berlin, castle and meet ...Nxe4 with Re1. This keeps queens on and avoids the Berlin endgame."
  }
};
export default spec;
