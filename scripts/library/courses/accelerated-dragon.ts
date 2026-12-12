import type { CourseSpec } from '../types';

const spec: CourseSpec = {
  "id": "course_accelerated_dragon",
  "title": "Accelerated Dragon",
  "color": "black",
  "root": [
    "e4",
    "c5"
  ],
  "description": "The Dragon bishop without ...d6: ...g6 early so ...d5 can come in one move. Includes the Hyper-Accelerated move order.",
  "summary": "After 2.Nf3 the course teaches both 2...Nc6 with ...g6 (Accelerated) and 2...g6 at once (Hyper-Accelerated), each as its own system. Against the Maróczy Bind you play ...Bg7, ...Nf6, ...d6 and ...O-O and loosen the clamp later. Against the Rossolimo and other anti-Sicilians the fianchetto stays.",
  "params": {
    "minReach": 0.007,
    "minMoveGames": 15,
    "minGames": 40,
    "maxPly": 20,
    "chapterPly": 14,
    "minChapterLines": 5
  },
  "choices": {
    "e4 c5 Nf3 Nc6 d4": "cxd4",
    "e4 c5 Nf3 Nc6 d4 cxd4 Nxd4": "g6",
    "e4 c5 Nf3 Nc6 d4 cxd4 Nxd4 g6 c4": "Nf6",
    "e4 c5 Nf3 Nc6 d4 cxd4 Nxd4 g6 Nc3": "Bg7",
    "e4 c5 Nf3 Nc6 Bb5": "g6",
    "e4 c5 Nf3 g6 d4": "cxd4",
    "e4 c5 Nf3 g6 d4 cxd4 Nxd4": "Nc6",
    "e4 c5 Nc3": "Nc6"
  },
  "systems": {
    "e4 c5 Nf3": [
      "Nc6",
      "g6"
    ]
  },
  "ideas": {
    "e4 c5 Nf3 Nc6 d4 cxd4 Nxd4 g6": "The Accelerated Dragon: the bishop reaches g7 before ...d6, so Black can later play ...d5 in one go. The Yugoslav Attack is less effective here.",
    "e4 c5 Nf3 Nc6 d4 cxd4 Nxd4 g6 c4": "The Maróczy Bind: c4 and e4 clamp d5. Black plays ...Bg7, ...Nf6, ...d6 and ...O-O, then ...a5, ...Nd7-c5 or ...f5 to loosen the bind.",
    "e4 c5 Nf3 g6": "The Hyper-Accelerated move order: ...g6 at move two keeps ...Nc6 and ...d5 options; after d4 cxd4 Nxd4 Nc6 it transposes.",
    "e4 c5 Nf3 Nc6 Bb5 g6": "Against the Rossolimo, fianchetto anyway: ...Bg7 and ...Nf6, or ...e5 with ...Nge7. If Bxc6, take back towards the centre with ...dxc6."
  }
};
export default spec;
