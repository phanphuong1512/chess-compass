import type { CourseSpec } from '../types';

/*
 * One course for the whole Sicilian as Black. The open main line branches at move 5 into the
 * two systems (Najdorf, Dragon); every anti-Sicilian (Alapin, Closed, Grand Prix, Rossolimo /
 * Moscow, Smith-Morra) is a chapter of the same course, not a course of its own.
 */
const spec: CourseSpec = {
  id: 'course_sicilian_classical',
  title: 'Sicilian Defence',
  color: 'black',
  root: ['e4', 'c5'],
  description:
    'The whole Sicilian as Black in one course: the Najdorf and the Dragon against the Open Sicilian, and every anti-Sicilian White tries, each as its own chapter.',
  summary:
    'After 2.Nf3 d6 3.d4 cxd4 4.Nxd4 Nf6 5.Nc3 you have two systems. The Najdorf (5...a6) keeps every option: ...e5 or ...e6, against the English Attack, 6.Bg5, 6.Be2, 6.Bc4 and the rest. The Dragon (5...g6) puts the bishop on the long diagonal and races White on opposite wings in the Yugoslav Attack. The Moscow (3.Bb5+), 4.Qxd4, Alapin, Closed, Grand Prix and Smith-Morra are chapters of the same course, answered the way masters do.',
  params: { minReach: 0.0015, minMoveGames: 12, minGames: 30, maxPly: 30, chapterPly: 16, minChapterLines: 6 },
  choices: {
    'e4 c5 Nf3': 'd6',
    'e4 c5 Nf3 d6 d4 cxd4 Nxd4': 'Nf6',
  },
  systems: {
    'e4 c5 Nf3 d6 d4 cxd4 Nxd4 Nf6 Nc3': ['a6', 'g6'],
  },
  ideas: {
    'e4 c5':
      'The Sicilian fights for d4 from the side. After a later ...cxd4 Black has two central pawns against one and the half-open c-file, at the cost of some development.',
    'e4 c5 Nf3 d6':
      "...d6 takes e5 away from White's pawn and knight and prepares ...Nf6. Both the Najdorf and the Dragon stay available.",
    'e4 c5 Nf3 d6 d4 cxd4':
      "Trade the c-pawn for White's d-pawn: two central pawns against one, and the c-file for your rooks.",
    'e4 c5 Nf3 d6 d4 cxd4 Nxd4 Nf6':
      'Hit e4 at once, so White must defend it with Nc3 and cannot set up the Maroczy Bind with c4.',
    'e4 c5 Nf3 d6 d4 cxd4 Qxd4 Nc6':
      'Develop with tempo on the early queen. After Bb5 ...Bd7 the bishop pair or a solid ...Nf6, ...e6 set-up follows.',
    'e4 c5 Nf3 d6 d4 cxd4 Nxd4 Nf6 Nc3 a6':
      "The Najdorf. ...a6 keeps the knights and bishop off b5 and prepares ...e5 or ...e6 and ...b5. Black waits to see White's set-up before choosing.",
    'e4 c5 Nf3 d6 d4 cxd4 Nxd4 Nf6 Nc3 a6 Be3 e5':
      'Against the English Attack ...e5 kicks the d4-knight and takes d4 for good. The price is the d5 hole, which the bishop on e6 will guard.',
    'e4 c5 Nf3 d6 d4 cxd4 Nxd4 Nf6 Nc3 a6 Be3 e5 Nb3 Be6':
      "The bishop controls d5. Next ...Be7 and ...Nbd7, and ...d5 as soon as White lets it: that break frees Black's whole game.",
    'e4 c5 Nf3 d6 d4 cxd4 Nxd4 Nf6 Nc3 a6 Be3 e5 Nb3 Be6 f3 h5':
      'White wants g4-g5. ...h5 stops it before it starts, so the kingside stays closed and Black keeps both castling options.',
    'e4 c5 Nf3 d6 d4 cxd4 Nxd4 Nf6 Nc3 a6 Be3 e5 Nb3 Be6 Qd2 Nbd7':
      'Against Qd2 without f3 ...Nbd7 covers f6 and c5; ...Be7, ...O-O and ...b5 follow, with play on the queenside.',
    'e4 c5 Nf3 d6 d4 cxd4 Nxd4 Nf6 Nc3 a6 Bg5 e6':
      'Against 6.Bg5 ...e6 keeps d5 covered and lets the bishop come to e7 to break the pin.',
    'e4 c5 Nf3 d6 d4 cxd4 Nxd4 Nf6 Nc3 a6 Bg5 e6 f4 Qb6':
      'The Poisoned Pawn. The queen hits b2 and the d4-knight; White either gives a pawn or loses time retreating.',
    'e4 c5 Nf3 d6 d4 cxd4 Nxd4 Nf6 Nc3 a6 Bg5 e6 f4 Qb6 Qd2 Qxb2':
      'Take the pawn: the queen comes back through ...Qa3. White gets development and attacking chances, so learn the lines to the end.',
    'e4 c5 Nf3 d6 d4 cxd4 Nxd4 Nf6 Nc3 a6 Be2 e5':
      'Against the quiet 6.Be2 the classical plan: ...e5, ...Be7, ...O-O and ...Be6, fighting for d5.',
    'e4 c5 Nf3 d6 d4 cxd4 Nxd4 Nf6 Nc3 a6 Be2 e5 Nb3 Be7':
      'Develop and castle before anything else. With the knight on b3 White has no pressure on d6, so Black has time.',
    'e4 c5 Nf3 d6 d4 cxd4 Nxd4 Nf6 Nc3 a6 h3 e5':
      '6.h3 prepares g4. ...e5 hits the centre first; after Nde2 ...h5 stops g4 for good.',
    'e4 c5 Nf3 d6 d4 cxd4 Nxd4 Nf6 Nc3 a6 Bc4 e6':
      'Against the Sozin bishop ...e6 blocks the a2-g8 diagonal so the bishop hits a pawn, not f7.',
    'e4 c5 Nf3 d6 d4 cxd4 Nxd4 Nf6 Nc3 a6 Bc4 e6 Bb3 b5':
      'Gain space with tempo: ...b5-b4 hits the c3-knight and ...Bb7 adds pressure on e4.',
    'e4 c5 Nf3 d6 d4 cxd4 Nxd4 Nf6 Nc3 a6 f4 e5':
      'Against 6.f4 ...e5 hits the knight and the f4-pawn at once; ...Nbd7 and ...Be7 follow.',
    'e4 c5 Nf3 d6 d4 cxd4 Nxd4 Nf6 Nc3 g6':
      'The Dragon. The bishop goes to g7 and looks down the long diagonal at b2 and the white king if it castles long.',
    'e4 c5 Nf3 d6 d4 cxd4 Nxd4 Nf6 Nc3 g6 Be3 Bg7 f3 O-O':
      "Castle quickly: the Yugoslav Attack (Qd2, O-O-O, h4-h5) is coming and Black's counterplay needs the king safe first.",
    'e4 c5 Nf3 d6 d4 cxd4 Nxd4 Nf6 Nc3 g6 Be3 Bg7 f3 O-O Qd2 Nc6':
      'Develop and hit d4. Then ...Bd7, ...Rc8 and ...Ne5-c4 on the c-file, or ...d5 at once when White castles long.',
    'e4 c5 Nf3 d6 d4 cxd4 Nxd4 Nf6 Nc3 g6 Be2 Bg7 O-O O-O':
      'The Classical Dragon has no race: ...Nc6 and ...d5 or ...Be6 give Black easy play.',
    'e4 c5 Nf3 d6 d4 cxd4 Nxd4 Nf6 Nc3 g6 Bc4 Bg7':
      'Against an early Bc4 just develop; ...O-O, ...Nc6 and ...Nxd4 or ...Qb6 tickle the bishop.',
    'e4 c5 Nf3 d6 Bb5+ Bd7':
      'The Moscow. Block with the bishop: trading light-squared bishops removes a piece Black often struggles to place.',
    'e4 c5 Nf3 d6 Bb5+ Bd7 Bxd7+ Qxd7':
      'Recapture with the queen so the b8-knight can go to c6. Then ...Nf6 and ...g6 or ...e6.',
    'e4 c5 Nf3 d6 Bb5+ Bd7 Bxd7+ Qxd7 O-O Nc6':
      'Develop the knight before ...Nf6; if White plays c3 and d4, Black takes on e4 or keeps the centre tense.',
    'e4 c5 Nc3 d6':
      'Against 2.Nc3 ...d6 keeps every set-up open. Black does not need to know the Open Sicilian theory if White goes for the Closed.',
    'e4 c5 Nc3 d6 f4 g6':
      'Against the Grand Prix the fianchetto: the bishop on g7 eyes the long diagonal and covers the king if White plays f4-f5.',
    'e4 c5 c3 Nf6':
      'Against the Alapin ...Nf6 hits e4 at once, so White cannot build the ideal centre with d4 in peace.',
    'e4 c5 c3 Nf6 e5 Nd5':
      'The knight is safe on d5 because the c-pawn that would chase it is on c3. ...d6 or ...cxd4 and ...Nc6 attack e5 next.',
  },
};
export default spec;
