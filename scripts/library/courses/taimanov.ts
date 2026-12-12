import type { CourseSpec } from '../types';

const spec: CourseSpec = {
  "id": "course_taimanov",
  "title": "Sicilian Taimanov",
  "color": "black",
  "root": [
    "e4",
    "c5",
    "Nf3",
    "e6",
    "d4",
    "cxd4",
    "Nxd4",
    "Nc6"
  ],
  "description": "...e6 and ...Nc6 with the d-pawn held back: flexible piece play and few forced lines.",
  "summary": "Against 5.Nc3 you play ...Qc7 and follow with ...a6, ...Nf6 and ...Bb4 or ...b5. Against 5.Nb5 you stop Nd6+ with ...d6 and build a Hedgehog-like set-up. Against the English Attack you counter on the queenside.",
  "params": {
    "minReach": 0.004,
    "minMoveGames": 10,
    "minGames": 30,
    "maxPly": 22,
    "chapterPly": 12,
    "minChapterLines": 4
  },
  "choices": {
    "e4 c5 Nf3 e6 d4 cxd4 Nxd4 Nc6 Nc3": "Qc7",
    "e4 c5 Nf3 e6 d4 cxd4 Nxd4 Nc6 Nb5": "d6",
    "e4 c5 Nf3 e6 d4 cxd4 Nxd4 Nc6 Nc3 Qc7 Be3": "a6"
  },
  "ideas": {
    "e4 c5 Nf3 e6 d4 cxd4 Nxd4 Nc6": "The Taimanov: ...e6 and ...Nc6 keep the d-pawn back, so Black can use c7, a6 and b4 before deciding the centre.",
    "e4 c5 Nf3 e6 d4 cxd4 Nxd4 Nc6 Nc3 Qc7": "The queen watches e5 and c3; ...a6, ...Nf6 and ...Bb4 or ...b5 follow.",
    "e4 c5 Nf3 e6 d4 cxd4 Nxd4 Nc6 Nb5 d6": "Stop Nd6+. After c4, ...Nf6, ...a6 and ...Be7 give a Hedgehog-like set-up.",
    "e4 c5 Nf3 e6 d4 cxd4 Nxd4 Nc6 Nc3 Qc7 Be3 a6": "Against the English Attack (Be3, Qd2, O-O-O), Black counters with ...Nf6 and ...Bb4, or ...b5 and ...Bb7."
  }
};
export default spec;
