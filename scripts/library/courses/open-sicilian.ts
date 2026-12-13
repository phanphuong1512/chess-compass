import type { CourseSpec } from '../types';

// White vs Sicilian. The Rossolimo, Alapin, Grand Prix and Smith-Morra are systems of this book, not books of their own.
const spec: CourseSpec = {
  "id": "course_open_sicilian",
  "title": "White vs Sicilian",
  "color": "white",
  "root": [
    "e4",
    "c5"
  ],
  "description": "Every way White meets the Sicilian, each as its own chapter: the Open Sicilian, the Rossolimo, the Alapin, the Grand Prix Attack and the Smith-Morra Gambit.",
  "summary": "In the Open Sicilian (2.Nf3 and 3.d4) you play the English Attack against the Najdorf and the Yugoslav set-up against the Dragon; against 2...Nc6 the Rossolimo 3.Bb5 is a second system. The Alapin (2.c3) prepares d4 with a pawn recapture, the Grand Prix (2.Nc3 and f4) aims at the king, and the Smith-Morra (2.d4 cxd4 3.c3) gives a pawn for open lines. Lines stop where the middlegame plan is clear.",
  "params": {
    "minReach": 0.0015,
    "minMoveGames": 15,
    "minGames": 40,
    "maxPly": 22,
    "chapterPly": 12,
    "minChapterLines": 4
  },
  "choices": {
    "e4 c5 Nf3 d6": "d4",
    "e4 c5 Nf3 e6": "d4",
    "e4 c5 Nf3 g6": "d4",
    "e4 c5 Nf3 d6 d4 cxd4": "Nxd4",
    "e4 c5 Nf3 Nc6 d4 cxd4": "Nxd4",
    "e4 c5 Nf3 e6 d4 cxd4": "Nxd4",
    "e4 c5 Nf3 d6 d4 cxd4 Nxd4 Nf6": "Nc3",
    "e4 c5 Nf3 d6 d4 cxd4 Nxd4 Nf6 Nc3 a6": "Be3",
    "e4 c5 Nf3 d6 d4 cxd4 Nxd4 Nf6 Nc3 g6": "Be3",
    "e4 c5 Nf3 Nc6 Bb5 g6": "O-O",
    "e4 c5 Nf3 Nc6 Bb5 e6": "O-O",
    "e4 c5 c3 d5": "exd5",
    "e4 c5 c3 d5 exd5 Qxd5": "d4",
    "e4 c5 c3 Nf6": "e5",
    "e4 c5 c3 Nf6 e5 Nd5": "d4",
    "e4 c5 Nc3 Nc6": "f4",
    "e4 c5 Nc3 d6": "f4",
    "e4 c5 Nc3 Nc6 f4 g6": "Nf3",
    "e4 c5 Nc3 Nc6 f4 e6": "Nf3",
    "e4 c5 Nc3 Nc6 f4 d6": "Nf3",
    "e4 c5 d4 cxd4 c3 dxc3": "Nxc3",
    "e4 c5 d4 cxd4": "c3"
  },
  "ideas": {
    "e4 c5 Nf3": "Prepare d4. White trades the d-pawn for Black's c-pawn and gets open lines and a lead in development; Black gets an extra central pawn.",
    "e4 c5 Nf3 d6 d4 cxd4 Nxd4 Nf6 Nc3 a6 Be3": "English Attack against the Najdorf: f3, Qd2, O-O-O and g4-g5. White attacks on the kingside while Black counterattacks on the queenside.",
    "e4 c5 Nf3 d6 d4 cxd4 Nxd4 Nf6 Nc3 g6 Be3": "Against the Dragon, the Yugoslav set-up: f3, Qd2, Bh6 to trade the dragon bishop, and h4-h5 to open the h-file.",
    "e4 c5 Nf3 Nc6 d4 cxd4 Nxd4": "The knight sits on d4. Against ...Nf6, Nc3 brings the Sveshnikov ...e5; against ...e6 or ...g6, Nc3 and Be3 keep things flexible.",
    "e4 c5 Nf3 e6 d4 cxd4 Nxd4": "Against ...e6 systems (Taimanov, Kan, Four Knights) White develops with Nc3 and Be2 or Bd3 and aims at the weak d6-square.",
    "e4 c5 Nf3 Nc6 Bb5": "The Rossolimo pins the knight before d4 is needed. White often gives the bishop for the knight to double Black's c-pawns.",
    "e4 c5 Nf3 Nc6 Bb5 g6 O-O": "Castle and keep Bxc6 in reserve. Re1 and c3 prepare d4, hitting the c5-pawn.",
    "e4 c5 Nf3 Nc6 Bb5 e6 O-O": "Castle quickly. Re1 and e5, or Bxc6 with b3 and Bb2, fight for the dark squares.",
    "e4 c5 c3": "The Alapin prepares d4 so White can recapture with a pawn. Black must hit the centre at once with ...d5 or ...Nf6.",
    "e4 c5 c3 d5 exd5 Qxd5 d4": "The queen on d5 is exposed. Nf3, Be2 and O-O follow; after ...cxd4 cxd4 White has an isolated pawn but active pieces.",
    "e4 c5 c3 Nf6 e5 Nd5 d4": "Gain space with tempo. The d5-knight is well placed, but after ...cxd4 cxd4 White keeps e5 and a firm centre.",
    "e4 c5 Nc3": "The knight comes out first so f2-f4 stays available. White's aim is a kingside attack, not an open centre.",
    "e4 c5 Nc3 Nc6 f4": "The Grand Prix Attack: Nf3, Bc4 or Bb5, O-O, then Qe1-h4 or the f4-f5 break.",
    "e4 c5 Nc3 Nc6 f4 g6 Nf3": "Against the fianchetto, Bb5 or Bc4, castling, d3 and Qe1-h4. The f5 break opens lines toward Black's king.",
    "e4 c5 d4 cxd4 c3": "The Smith-Morra offers the d-pawn for quick development and open c- and d-files.",
    "e4 c5 d4 cxd4 c3 dxc3 Nxc3": "Nf3, Bc4, O-O, Qe2 and Rd1 follow. Black's d-pawn and queen on the d-file feel the pressure."
  },
  "systems": {
    "e4 c5": [
      "Nf3",
      "c3",
      "Nc3",
      "d4"
    ],
    "e4 c5 Nf3 Nc6": [
      "d4",
      "Bb5"
    ]
  }
};
export default spec;
