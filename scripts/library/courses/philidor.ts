import type { CourseSpec } from '../types';

const spec: CourseSpec = {
  "id": "course_philidor",
  "title": "Philidor Defence",
  "color": "black",
  "root": [
    "e4",
    "e5",
    "Nf3",
    "d6"
  ],
  "description": "Defend e5 with a pawn and build the Hanham set-up: solid, compact and hard to break down.",
  "summary": "After 3.d4 you play ...Nf6 first, so that after Nc3 ...Nbd7 holds e5 without allowing a queen trade. Then ...Be7, ...O-O, ...c6 and ...Qc7 complete the Hanham. Black is cramped but sound; the course shows the traps White sets on f7.",
  "params": {
    "minReach": 0.004,
    "minMoveGames": 10,
    "minGames": 30,
    "maxPly": 22,
    "chapterPly": 12,
    "minChapterLines": 4
  },
  "choices": {
    "e4 e5 Nf3 d6 d4": "Nf6",
    "e4 e5 Nf3 d6 d4 Nf6 Nc3": "Nbd7"
  },
  "ideas": {
    "e4 e5 Nf3 d6": "The Philidor defends e5 with a pawn. Solid but passive: Black aims for ...Nbd7, ...Be7, ...O-O and ...c6, holding e5.",
    "e4 e5 Nf3 d6 d4 Nf6": "...Nf6 first, so that after Nc3 the knight on d7 holds e5 without allowing dxe5 dxe5 Qxd8+.",
    "e4 e5 Nf3 d6 d4 Nf6 Nc3 Nbd7": "The Hanham: ...Be7, ...O-O, ...c6 and ...Qc7. Watch Bc4 and Ng5 against f7."
  }
};
export default spec;
