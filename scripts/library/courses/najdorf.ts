import type { CourseSpec } from '../types';

const spec: CourseSpec = {
  "id": "course_najdorf",
  "title": "Sicilian Najdorf",
  "color": "black",
  "root": ["e4", "c5", "Nf3", "d6", "d4", "cxd4", "Nxd4", "Nf6", "Nc3", "a6"],
  "description": "5...a6 keeps every option open: ...e5 or ...e6, ...b5 and play on the c-file.",
  "summary": "The quiet ...a6 stops Nb5 and Bb5 and prepares ...b5 or ...e5. You learn the main replies: 6.Be3 (English Attack), 6.Bg5, 6.Be2 and 6.Bc4, with ...e5 or ...e6 chosen the way masters do, and the typical plans: ...b5-b4, ...Nbd7-c5 and the exchange on c3.",
  "params": { "minReach": 0.004, "minMoveGames": 10, "minGames": 30, "maxPly": 22, "chapterPly": 12, "minChapterLines": 4 },
  "choices": {},
  "ideas": {
    "e4 c5 Nf3 d6 d4 cxd4 Nxd4 Nf6 Nc3 a6": "The Najdorf: ...a6 takes b5 from White's pieces and prepares ...e5 or ...e6 and ...b5, deciding the centre only after White commits."
  }
};
export default spec;
