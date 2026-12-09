import type { CourseSpec } from '../types';

const spec: CourseSpec = {
  id: 'course_kings_indian',
  title: "King's Indian Defence",
  color: 'black',
  root: ['d4', 'Nf6', 'c4', 'g6'],
  description:
    'Let White build a big centre, then hit it with ...e5 and attack on the kingside. The fighting choice of Fischer, Kasparov and Radjabov.',
  summary:
    'The set-up is ...Bg7, ...d6, ...O-O and ...e5 against almost everything. When White closes the centre with d5 you play ...Ne7, ...Nd7 or ...Ne8 and push ...f5: the Mar del Plata race of your kingside storm against White\'s c5 break. Against the Sämisch, Four Pawns, Averbakh and Fianchetto systems the same ...e5 or ...c5 levers apply.',
  params: { minReach: 0.003, minMoveGames: 15, minGames: 40, maxPly: 28, chapterPly: 16, minChapterLines: 5 },
  choices: {
    'd4 Nf6 c4 g6 Nc3': 'Bg7',
    'd4 Nf6 c4 g6 Nf3': 'Bg7',
    'd4 Nf6 c4 g6 g3': 'Bg7',
    'd4 Nf6 c4 g6 Nc3 Bg7 e4': 'd6',
    'd4 Nf6 c4 g6 Nc3 Bg7 e4 d6 Nf3': 'O-O',
    'd4 Nf6 c4 g6 Nc3 Bg7 e4 d6 Nf3 O-O Be2': 'e5',
    'd4 Nf6 c4 g6 Nc3 Bg7 e4 d6 Nf3 O-O Be2 e5 O-O': 'Nc6',
    'd4 Nf6 c4 g6 Nc3 Bg7 e4 d6 Nf3 O-O Be2 e5 O-O Nc6 d5': 'Ne7',
    'd4 Nf6 c4 g6 Nc3 Bg7 e4 d6 f3': 'O-O',
  },
  ideas: {
    'd4 Nf6 c4 g6 Nc3 Bg7 e4 d6':
      'The King\'s Indian set-up: Black lets White take the centre with c4, d4 and e4, then attacks it with ...e5 or ...c5 once castled. The g7-bishop is the soul of the defence: keep it.',
    'd4 Nf6 c4 g6 Nc3 Bg7 e4 d6 Nf3 O-O Be2 e5':
      'The Classical main line. ...e5 asks White to choose: keep the tension, exchange on e5 (a harmless endgame), or close the centre with d5 and race on opposite wings.',
    'd4 Nf6 c4 g6 Nc3 Bg7 e4 d6 Nf3 O-O Be2 e5 O-O Nc6 d5 Ne7':
      'The Mar del Plata. The centre is locked, so both sides attack where their pawns point: White on the queenside with c5, Black on the kingside with ...Nd7 (or ...Nh5), ...f5, ...f4 and ...g5. Speed matters more than material.',
    'd4 Nf6 c4 g6 Nc3 Bg7 e4 d6 Nf3 O-O Be2 e5 O-O Nc6 d5 Ne7 Ne1 Nd7':
      'The knight clears the way for ...f5. After ...f4 Black follows with ...g5-g4 and brings the rook and the d7-knight (via f6) to the kingside; the c8-bishop often goes to the attack too.',
    'd4 Nf6 c4 g6 Nc3 Bg7 e4 d6 Nf3 O-O Be2 e5 O-O Nc6 d5 Ne7 b4 Nh5':
      'Against the Bayonet (9.b4) the knight goes to h5 at once: it prepares ...f5 and eyes f4. White\'s queenside play is fast, so Black must not lose a tempo.',
    'd4 Nf6 c4 g6 Nc3 Bg7 e4 d6 Nf3 O-O Be2 e5 O-O Nc6 d5 Ne7 Nd2 a5':
      '...a5 slows White\'s b4 and c5. White needs a3, Rb1 and b4 to open the queenside, which gives Black time for ...Nd7 and ...f5.',
    'd4 Nf6 c4 g6 Nc3 Bg7 e4 d6 Nf3 O-O Be2 e5 O-O Nc6 Be3 Ng4':
      'The bishop on e3 is a target: ...Ng4 hits it and prepares ...f5. White usually retreats Bg5 and Black answers ...f6, keeping the knight active.',
    'd4 Nf6 c4 g6 Nc3 Bg7 e4 d6 f3 O-O Be3 c5':
      'Against the Sämisch, the pawn sacrifice ...c5 strikes at d4 before White\'s kingside attack (Qd2, Bh6, h4-h5) starts. After dxc5 dxc5 Black gets fast development and the d-file.',
    'd4 Nf6 c4 g6 Nc3 Bg7 e4 d6 Be2 O-O Bg5 c5':
      'Against the Averbakh, ...c5 hits d4 at once. If White closes with d5, Black plays ...e6 or ...b5 ideas for queenside play, and ...h6 asks the g5-bishop where it is going.',
    'd4 Nf6 c4 g6 Nc3 Bg7 e4 d6 f4 O-O Nf3 c5':
      'The Four Pawns Attack builds a huge centre. ...c5 undermines it at once; after d5 and ...e6 Black opens the e-file against the overextended pawns.',
    'd4 Nf6 c4 g6 Nc3 Bg7 e4 d6 h3 O-O':
      'The Makogonov system: h3 keeps ...Ng4 and ...Bg4 away and prepares Be3 and g4. Black answers with the usual ...e5, or ...c5 against Bg5.',
  },
};
export default spec;
