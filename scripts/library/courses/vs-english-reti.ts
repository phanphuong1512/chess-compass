import type { CourseSpec } from '../types';

const spec: CourseSpec = {
  "id": "course_vs_english_reti",
  "title": "Black vs English and Réti",
  "color": "black",
  "root": [],
  "movesLabel": "1. c4 / 1. Nf3",
  "description": "One answer to the flank openings: ...e5 against 1.c4 and ...d5 against 1.Nf3.",
  "summary": "Against the English you play 1...e5, a Sicilian with colours reversed, and develop ...Nf6, ...Nc6 and ...Bb4 or ...d5. Against the Réti you take the centre with 1...d5 and choose a solid Queen's Gambit type position. 1.e4, 1.d4 and other first moves are left to their own courses.",
  "params": {
    "minReach": 0.0008,
    "minMoveGames": 15,
    "minGames": 40,
    "maxPly": 18,
    "chapterPly": 10,
    "minChapterLines": 4
  },
  "choices": {
    "c4": "e5",
    "Nf3": "d5",
    "c4 e5 Nc3": "Nf6",
    "c4 e5 g3": "Nf6"
  },
  "exclude": {
    "": [
      "e4",
      "d4",
      "g3",
      "b3",
      "f4",
      "Nc3",
      "b4",
      "e3",
      "d3",
      "c3",
      "g4",
      "a3",
      "h3",
      "h4",
      "a4",
      "f3",
      "Na3",
      "Nh3"
    ]
  },
  "ideas": {
    "c4 e5": "Against the English, take the centre with ...e5: a Sicilian with colours reversed. Black develops ...Nf6, ...Nc6 and ...Bb4 or ...d5.",
    "c4 e5 Nc3 Nf6": "...Bb4 and ...O-O, or ...d5 if White allows it; Black's pieces come out naturally.",
    "Nf3 d5": "Against the Réti, take the centre with ...d5. After c4, Black chooses ...e6 or ...c6 for a solid Queen's Gambit type position."
  }
};
export default spec;
