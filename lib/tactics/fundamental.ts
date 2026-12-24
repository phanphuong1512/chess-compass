import type { TacticTopic } from './types';

// The exercises are positions from real games (Lichess puzzle database, CC0); `rating` is theirs.
export const FUNDAMENTAL_TOPICS: TacticTopic[] = [
  {
    id: 'pin',
    section: 'fundamental',
    title: 'Pin',
    subtitle: 'Pin it to win it',
    concept:
      'A pin restricts an enemy piece from moving because doing so would expose a more valuable piece—or the king—behind it.',
    lichessAngle: 'pin',
    exercises: [
      {
        id: 'pin-1',
        rating: 845,
        fen: '6k1/5rpp/p4n2/np6/8/1BN5/PPP2qPP/2KR4 w - - 0 21',
        setupMove: { from: 'f8', to: 'f7' },
        solution: ['d1d8', 'f6e8', 'd8e8'],
        look: {
          en: 'Bishop b3 looks at king g8 through rook f7. What can that rook no longer do?',
          vi: 'Tượng b3 nhìn vào Vua g8 xuyên qua Xe f7. Xe đó không còn làm được việc gì?',
        },
        why: {
          en: 'Rook f7 is pinned, so it cannot go back to f8. The knight on e8 only delays the back-rank mate.',
          vi: 'Xe f7 bị giằng nên không về f8 đỡ được. Mã nhảy vào e8 chỉ làm chậm đòn chiếu hết hàng cuối.',
        },
      },
      {
        id: 'pin-2',
        rating: 1256,
        fen: 'rn4k1/p1p1qppp/1p6/8/6Q1/8/P4PPP/3R2K1 w - - 2 22',
        setupMove: { from: 'd8', to: 'e7' },
        solution: ['g4c8', 'e7f8', 'd1d8'],
        look: {
          en: 'The back rank has one defender. Force it to stand in front of its king.',
          vi: 'Hàng cuối chỉ có một quân giữ. Ép nó đứng ngay trước mặt Vua mình.',
        },
        why: {
          en: 'After Qc8+ the queen has to block on f8, where it is pinned. Rd8 attacks it a second time and it cannot leave.',
          vi: 'Sau Qc8+, Hậu buộc phải chắn ở f8 và bị giằng tại đó. Rd8 đánh thêm lần nữa và Hậu không chạy được.',
        },
      },
      {
        id: 'pin-3',
        rating: 1550,
        fen: '8/p4k1p/4p1p1/2bbP3/2p1BPP1/2P1BK2/1r5P/R7 b - - 7 33',
        setupMove: { from: 'd2', to: 'e3' },
        solution: ['d5e4', 'f3e4', 'b2e2', 'e4f3', 'e2e3'],
        look: {
          en: 'Pull the king to a square from which bishop e3 can no longer move freely.',
          vi: 'Kéo Vua tới ô khiến Tượng e3 không còn đi thoải mái được.',
        },
        why: {
          en: 'Bxe4+ brings the king to e4, on one file with its bishop. Rook e2 pins it, and bishop c5 protects your rook when it takes on e3.',
          vi: 'Bxe4+ lôi Vua lên e4, cùng cột với Tượng. Re2 giằng Tượng, và Tượng c5 bảo vệ Xe khi nó ăn ở e3.',
        },
      },
      {
        id: 'pin-4',
        rating: 1697,
        fen: '4rr2/ppq3pk/1b2b1pp/8/3P3Q/5N2/PP4PP/4RR1K w - - 0 23',
        setupMove: { from: 'f7', to: 'g6' },
        solution: ['f3g5', 'h7g8', 'f1f8', 'g8f8', 'g5e6', 'e8e6', 'e1e6'],
        look: {
          en: 'The h-pawn stands between queen h4 and king h7. Which square is therefore safe for your knight?',
          vi: 'Tốt h đứng giữa Hậu h4 và Vua h7. Vậy ô nào an toàn cho Mã của bạn?',
        },
        why: {
          en: 'Pawn h6 is pinned, so Ng5+ cannot be taken. The knight then picks up e6 with check and the rooks finish the harvest.',
          vi: 'Tốt h6 bị giằng nên không ăn được Mã g5. Mã tiếp tục ăn e6 kèm chiếu rồi Xe gom nốt.',
        },
      },
      {
        id: 'pin-5',
        rating: 1947,
        fen: 'r3b1k1/1pp2ppp/p7/4N1n1/2PP1q2/1P2RP1P/P2Q1KP1/R7 b - - 4 24',
        setupMove: { from: 'g1', to: 'f2' },
        solution: ['g5e4', 'e3e4', 'f4d2'],
        look: {
          en: 'Your queen on f4 looks along two lines: down to king f2 and across to queen d2. What stands on each line?',
          vi: 'Hậu f4 của bạn nhìn theo hai đường: xuống Vua f2 và chéo tới Hậu d2. Quân nào đang chắn mỗi đường?',
        },
        why: {
          en: 'Pawn f3 is pinned to the king, so only the rook can take on e4. That opens the diagonal, and queen d2 falls with check.',
          vi: 'Tốt f3 bị giằng với Vua nên chỉ Xe ăn được ở e4. Đường chéo mở ra, và Hậu d2 mất kèm chiếu.',
        },
      },
    ],
  },
  {
    id: 'skewer',
    section: 'fundamental',
    title: 'Skewer',
    subtitle: 'Yum - skewers!',
    concept:
      'A skewer attacks a high-value piece (or the king) along a line so that when it steps aside, a valuable target behind it falls.',
    lichessAngle: 'skewer',
    exercises: [
      {
        id: 'skewer-1',
        rating: 842,
        fen: '7R/1r4k1/4K1P1/5p2/8/8/8/8 w - - 0 58',
        setupMove: { from: 'b5', to: 'b7' },
        solution: ['h8h7', 'g7g6', 'h7b7'],
        look: {
          en: 'King and rook stand on the seventh rank. Check so that you cannot be taken.',
          vi: 'Vua và Xe cùng đứng ở hàng 7. Chiếu sao cho không bị ăn miễn phí.',
        },
        why: {
          en: 'Rh7+ forces the king off the rank. Taking the g6-pawn is no comfort, because rook b7 falls.',
          vi: 'Rh7+ đuổi Vua khỏi hàng 7. Vua ăn được Tốt g6 cũng vô ích vì Xe b7 đã mất.',
        },
      },
      {
        id: 'skewer-2',
        rating: 1165,
        fen: '4r3/8/p7/1p2kn2/5n2/8/PPPN1P1P/6RK w - - 0 34',
        setupMove: { from: 'e6', to: 'f4' },
        solution: ['g1e1', 'e5f6', 'e1e8'],
        look: {
          en: 'Look down the e-file: who is in front, and who is behind?',
          vi: 'Nhìn dọc cột e: ai đứng trước, ai đứng sau?',
        },
        why: {
          en: 'Re1+ checks the king and x-rays the rook on e8. Wherever the king goes, you take.',
          vi: 'Re1+ chiếu Vua và nhìn xuyên tới Xe e8. Vua chạy đâu bạn cũng ăn được Xe.',
        },
      },
      {
        id: 'skewer-3',
        rating: 1605,
        fen: '5rk1/p4p2/B4p1b/4pb1p/8/P1rP1N1P/5PP1/RN1K3R b - - 4 17',
        setupMove: { from: 'd2', to: 'b1' },
        solution: ['c3c1', 'd1e2', 'c1h1'],
        look: {
          en: 'Your bishop h6 already protects one square on the first rank.',
          vi: 'Tượng h6 của bạn đang giữ sẵn một ô ở hàng 1.',
        },
        why: {
          en: 'Rc1+ is protected from h6, so the king has to step aside and rook h1 is lost.',
          vi: 'Rc1+ được Tượng h6 bảo vệ, Vua buộc phải tránh và Xe h1 mất.',
        },
      },
      {
        id: 'skewer-4',
        rating: 1817,
        fen: 'r5k1/r2q2pp/p1p1bp2/3n4/RP1P4/2PQ3P/5PP1/1NB1R1K1 b - - 3 20',
        setupMove: { from: 'f1', to: 'e1' },
        solution: ['e6f5', 'd3f1', 'f5b1'],
        look: {
          en: 'Queen d3 and knight b1 share a diagonal, and nobody protects the knight.',
          vi: 'Hậu d3 và Mã b1 nằm trên một đường chéo, và không ai giữ Mã.',
        },
        why: {
          en: 'A skewer without check: Bf5 chases the queen, and behind it knight b1 is free to take.',
          vi: 'Xiên không cần chiếu: Bf5 đuổi Hậu, và Mã b1 phía sau bị ăn không.',
        },
      },
      {
        id: 'skewer-5',
        rating: 2128,
        fen: '8/7p/8/Q7/Pp1K1k2/1P5P/8/4q3 b - - 0 52',
        setupMove: { from: 'd8', to: 'a5' },
        solution: ['e1c3', 'd4d5', 'c3e5', 'd5c4', 'e5a5'],
        look: {
          en: 'The first check does not win anything yet. Where do you want the king for the second?',
          vi: 'Nước chiếu đầu chưa ăn được gì. Bạn muốn Vua đứng đâu cho nước chiếu thứ hai?',
        },
        why: {
          en: 'Qc3+ drives the king to d5, and Qe5+ then puts king and queen on the same rank.',
          vi: 'Qc3+ đuổi Vua lên d5, rồi Qe5+ đặt Vua và Hậu trên cùng một hàng.',
        },
      },
    ],
  },
  {
    id: 'fork',
    section: 'fundamental',
    title: 'Fork',
    subtitle: 'Use the fork, Luke',
    concept:
      'A fork uses a single piece to attack two or more enemy targets at once so the opponent cannot save everything.',
    lichessAngle: 'fork',
    exercises: [
      {
        id: 'fork-1',
        rating: 987,
        fen: '4rk2/1r2pp2/3q1n1p/3PR1p1/7P/1P4P1/P2Q1PBK/4R3 b - - 0 39',
        setupMove: { from: 'h3', to: 'h4' },
        solution: ['f6g4', 'h2g1', 'g4e5'],
        look: {
          en: 'King h2 and rook e5. One knight move reaches both.',
          vi: 'Vua h2 và Xe e5. Một nước Mã chạm cả hai.',
        },
        why: {
          en: 'Ng4+ is check, so the rook has to stay where it is and gets taken.',
          vi: 'Ng4+ là chiếu, nên Xe đành đứng yên và bị ăn.',
        },
      },
      {
        id: 'fork-2',
        rating: 1321,
        fen: '8/p6p/1pBN2p1/8/8/3pn1P1/r4k1P/6RK w - - 0 42',
        setupMove: { from: 'd4', to: 'd3' },
        solution: ['d6e4', 'f2e2', 'e4c3', 'e2d2', 'c3a2'],
        look: {
          en: 'The knight needs two jumps. Plan the square of the second one first.',
          vi: 'Mã cần hai bước nhảy. Hãy chọn ô của bước thứ hai trước.',
        },
        why: {
          en: 'Ne4+ gains time, and Nc3+ then hits king and rook a2 together.',
          vi: 'Ne4+ lời một nhịp, rồi Nc3+ đánh cùng lúc Vua và Xe a2.',
        },
      },
      {
        id: 'fork-3',
        rating: 1490,
        fen: 'r2qkb1r/pp3ppb/2n5/1Bpp1PPp/3pPB1P/3P4/PPP1N3/R2QK2R b KQkq - 3 15',
        setupMove: { from: 'c1', to: 'f4' },
        solution: ['d8a5', 'c2c3', 'a5b5'],
        look: {
          en: 'Bishop b5 has no protection. Find a check that also sees it.',
          vi: 'Tượng b5 không có ai giữ. Tìm nước chiếu nhìn thấy cả nó.',
        },
        why: {
          en: 'Qa5+ attacks the king and the loose bishop. White blocks, and the bishop is gone.',
          vi: 'Qa5+ đánh Vua và cả Tượng lỏng lẻo. Trắng chắn, còn Tượng thì mất.',
        },
      },
      {
        id: 'fork-4',
        rating: 1918,
        fen: '2r3k1/1b1q1ppp/p2b4/3Pp1PP/1Pr5/4BB2/PP1Q1P2/1K4RR b - - 0 22',
        setupMove: { from: 'c3', to: 'b4' },
        solution: ['d7f5', 'b1a1', 'f5f3'],
        look: {
          en: 'The diagonal from f5 to king b1 is open. Which loose piece can you hit on the way?',
          vi: 'Đường chéo từ f5 tới Vua b1 đang mở. Tiện đường bạn đánh được quân lỏng nào?',
        },
        why: {
          en: 'Qf5+ checks along the diagonal and attacks bishop f3 on the file. Loose pieces are what forks live on.',
          vi: 'Qf5+ chiếu theo đường chéo và đánh Tượng f3 theo cột. Đòn bắt đôi sống nhờ các quân không được bảo vệ.',
        },
      },
      {
        id: 'fork-5',
        rating: 2216,
        fen: '6k1/5pp1/1p3n1p/3P2P1/2Pq1P2/3n1R1P/3Q3K/8 b - - 1 32',
        setupMove: { from: 'e1', to: 'd2' },
        solution: ['d3e5', 'd2d4', 'e5f3', 'h2g3', 'f3d4'],
        look: {
          en: 'Your knight shields your queen from White’s. It may still move, if it can win the queen back.',
          vi: 'Mã đang che cho Hậu bạn. Nó vẫn đi được, miễn là đòi lại được Hậu.',
        },
        why: {
          en: 'After Ne5 Qxd4 the knight takes f3 with check and comes back to d4 with a full piece of profit.',
          vi: 'Sau Ne5 Qxd4, Mã ăn f3 kèm chiếu rồi quay lại d4 và lời hẳn một quân.',
        },
      },
    ],
  },
  {
    id: 'discovered-attacks',
    section: 'fundamental',
    title: 'Discovered attack',
    subtitle: 'Including discovered checks',
    concept:
      'Moving a piece out of the way uncovers an attack from a slider hiding behind it—turning a two-piece team into an unblockable threat.',
    lichessAngle: 'discoveredAttack',
    exercises: [
      {
        id: 'discovered-attacks-1',
        rating: 902,
        fen: '5r2/p2q1pk1/2R4p/1Q1B2p1/3pP3/5P1n/1P3PKP/8 w - - 5 29',
        setupMove: { from: 'd6', to: 'd7' },
        solution: ['c6g6', 'g7g6', 'b5d7'],
        look: {
          en: 'Your queen b5 looks toward queen d7. Which piece hides her, and where can it check?',
          vi: 'Hậu b5 của bạn nhìn về Hậu d7. Quân nào chắn giữa, và nó chiếu được ở đâu?',
        },
        why: {
          en: 'Rook c6 leaves with check, the king takes it, and queen b5 sees queen d7.',
          vi: 'Xe c6 rời đi kèm chiếu, Vua ăn Xe, và Hậu b5 nhìn thẳng vào Hậu d7.',
        },
      },
      {
        id: 'discovered-attacks-2',
        rating: 961,
        fen: 'r2q1rk1/pbp1bpp1/1p2p2p/3n2N1/3PQ2P/3B1N2/PPP2PP1/1K1R3R b - - 3 15',
        setupMove: { from: 'f4', to: 'e4' },
        solution: ['d5c3', 'b2c3', 'b7e4'],
        look: {
          en: 'Bishop b7 aims at queen e4. Your knight is in the way, so let it leave loudly.',
          vi: 'Tượng b7 đang nhắm Hậu e4. Mã của bạn chắn đường, hãy cho nó rời đi thật ồn ào.',
        },
        why: {
          en: 'Nc3+ is check from the knight, and behind it the bishop now attacks the queen.',
          vi: 'Nc3+ là chiếu của Mã, còn Tượng phía sau đã tấn công Hậu.',
        },
      },
      {
        id: 'discovered-attacks-3',
        rating: 1317,
        fen: '5rk1/prpp1p1p/1p3p2/6NP/6Q1/1P2P3/P1PPKP2/7q w - - 0 19',
        setupMove: { from: 'a1', to: 'h1' },
        solution: ['g5e6', 'g8h8', 'g4g7'],
        look: {
          en: 'Queen g4 and king g8 share a file with your knight between them.',
          vi: 'Hậu g4 và Vua g8 cùng một cột, Mã của bạn đứng giữa.',
        },
        why: {
          en: 'Ne6+ opens the g-file, and the knight now guards g7. On h8 the king is mated on g7.',
          vi: 'Ne6+ mở cột g, và Mã giữ luôn ô g7. Vua sang h8 thì bị chiếu hết ở g7.',
        },
      },
      {
        id: 'discovered-attacks-4',
        rating: 1693,
        fen: '2kr1r2/pp1nbBpp/2p1P3/q1n2Q2/5B1P/2N2P2/PPP2P2/2KR3R b - - 0 17',
        setupMove: { from: 'e5', to: 'e6' },
        solution: ['c5b3', 'a2b3', 'a5f5'],
        look: {
          en: 'Queen a5 and queen f5 face each other on one rank. Your knight stands between them; where can it check?',
          vi: 'Hai Hậu a5 và f5 nhìn nhau trên một hàng. Mã của bạn đứng giữa; nó chiếu được ở đâu?',
        },
        why: {
          en: 'Nb3+ must be answered, and while White takes the knight you take the queen.',
          vi: 'Nb3+ buộc phải đỡ. Trắng ăn Mã thì bạn ăn Hậu.',
        },
      },
      {
        id: 'discovered-attacks-5',
        rating: 2028,
        fen: '1r4k1/p4pp1/1qpp1n1p/8/P1P5/4rR1P/1PB3P1/2RQ2K1 w - - 0 24',
        setupMove: { from: 'e8', to: 'e3' },
        solution: ['c4c5', 'b6c5', 'c2h7', 'g8h7', 'c1c5'],
        look: {
          en: 'Two steps: first bring the queen to the c-file, then open it with check.',
          vi: 'Hai bước: kéo Hậu vào cột c, rồi mở cột đó kèm chiếu.',
        },
        why: {
          en: 'c5 lures the queen in front of your rook. Bh7+ moves the bishop off the file with check, and the queen falls.',
          vi: 'c5 dụ Hậu vào trước mặt Xe. Bh7+ rút Tượng khỏi cột kèm chiếu, và Hậu mất.',
        },
      },
    ],
  },
  {
    id: 'double-check',
    section: 'fundamental',
    title: 'Double check',
    subtitle: 'A very powerful tactic',
    concept:
      'When two pieces check the king simultaneously, neither capturing nor blocking can answer both checks—the king is forced to move.',
    lichessAngle: 'doubleCheck',
    exercises: [
      {
        id: 'double-check-1',
        rating: 960,
        fen: 'r2q1r1k/pp2nbp1/2pp4/4p3/7N/2NP4/PPP1BP2/2KR3R w - - 0 19',
        setupMove: { from: 'g8', to: 'h8' },
        solution: ['h4g6', 'h8g8', 'h1h8'],
        look: {
          en: 'Rook h1 looks at king h8 through your own knight.',
          vi: 'Xe h1 nhìn Vua h8 xuyên qua Mã của chính bạn.',
        },
        why: {
          en: 'Ng6+ checks with knight and rook. The king can only go to g8, and Rh8 is mate there.',
          vi: 'Ng6+ chiếu bằng cả Mã và Xe. Vua chỉ còn g8, và Rh8 chiếu hết.',
        },
      },
      {
        id: 'double-check-2',
        rating: 1214,
        fen: '1kr5/p7/1p3p1N/2b3p1/4N1P1/2P1nPP1/P4K2/1R6 b - - 2 33',
        setupMove: { from: 'g2', to: 'f2' },
        solution: ['e3g4', 'f2e2', 'g4h6'],
        look: {
          en: 'Your bishop c5 stands behind knight e3. Let the knight take something with check.',
          vi: 'Tượng c5 đứng sau Mã e3. Hãy để Mã ăn thứ gì đó kèm chiếu.',
        },
        why: {
          en: 'Nxg4+ is a double check, so nobody may take the knight. Next it takes h6 too.',
          vi: 'Nxg4+ là chiếu kép nên không ai được ăn Mã. Nước sau nó ăn luôn h6.',
        },
      },
      {
        id: 'double-check-3',
        rating: 1521,
        fen: 'N1R2bk1/pp2rp1p/6p1/4n3/8/8/PPP2PPP/4KB1R b K - 0 15',
        setupMove: { from: 'd8', to: 'c8' },
        solution: ['e5f3', 'e1d1', 'e7e1'],
        look: {
          en: 'Rook e7 is waiting behind knight e5, and the king has not castled.',
          vi: 'Xe e7 đang chờ sau Mã e5, mà Vua Trắng chưa nhập thành.',
        },
        why: {
          en: 'Nf3+ checks twice. After Kd1 the rook mates on e1, guarded by the knight.',
          vi: 'Nf3+ chiếu kép. Sau Kd1, Xe chiếu hết ở e1, có Mã bảo vệ.',
        },
      },
      {
        id: 'double-check-4',
        rating: 1686,
        fen: '3r3k/6R1/1Q2p2p/1p1b4/8/P7/1PP2rPP/3K4 b - - 2 31',
        setupMove: { from: 'a6', to: 'b6' },
        solution: ['d5f3', 'd1e1', 'f2e2', 'e1f1', 'd8d1'],
        look: {
          en: 'Rook d8, bishop d5, king d1: one file. Then keep the king from breathing.',
          vi: 'Xe d8, Tượng d5, Vua d1 trên cùng một cột. Sau đó đừng để Vua thở.',
        },
        why: {
          en: 'Bf3+ gives a double check, Re2+ pushes the king to f1 and Rd1 is mate.',
          vi: 'Bf3+ chiếu kép, Re2+ đẩy Vua sang f1, và Rd1 chiếu hết.',
        },
      },
      {
        id: 'double-check-5',
        rating: 1902,
        fen: 'r1bq1r1k/ppp2p2/6Bp/n2PN3/8/P3P3/1B4PP/R6K w - - 0 23',
        setupMove: { from: 'g7', to: 'h6' },
        solution: ['e5f7', 'h8g8', 'f7h6'],
        look: {
          en: 'Bishop b2 sees king h8 once knight e5 moves. Do not worry about bishop g6.',
          vi: 'Tượng b2 nhìn thấy Vua h8 ngay khi Mã e5 rời đi. Đừng lo cho Tượng g6.',
        },
        why: {
          en: 'Nxf7+ checks twice, so there is no time to take on g6. On g8 the king runs into Nxh6 mate.',
          vi: 'Nxf7+ chiếu kép nên Đen không kịp ăn Tượng g6. Vua sang g8 thì dính Nxh6 chiếu hết.',
        },
      },
    ],
  },
  {
    id: 'overloaded-pieces',
    section: 'fundamental',
    title: 'Overloaded piece',
    subtitle: 'They have too much work',
    concept:
      'An overloaded defender has two vital duties at once; attacking or taking one leaves the other fatally exposed.',
    lichessAngle: 'deflection',
    exercises: [
      {
        id: 'overloaded-pieces-1',
        rating: 993,
        fen: '5rk1/p5pp/1p1p4/1P2p2q/2n1P3/3RN2P/P5QK/3R4 b - - 0 30',
        setupMove: { from: 'd5', to: 'e3' },
        solution: ['c4e3', 'd3e3', 'h5d1'],
        look: {
          en: 'Rook d3 protects two things. Name them.',
          vi: 'Xe d3 đang giữ hai thứ. Đó là gì?',
        },
        why: {
          en: 'It guards knight e3 and rook d1. Take on e3, it recaptures, and d1 is free.',
          vi: 'Nó giữ Mã e3 và Xe d1. Ăn ở e3, nó ăn lại, và d1 bị bỏ trống.',
        },
      },
      {
        id: 'overloaded-pieces-2',
        rating: 1176,
        fen: '1r4k1/2q1b2p/4p3/R1PpPpp1/8/1NQ1P1P1/5P1P/6K1 b - - 0 26',
        setupMove: { from: 'g2', to: 'g3' },
        solution: ['b8b3', 'c3b3', 'c7a5'],
        look: {
          en: 'Queen c3 holds a knight and a rook at the same time.',
          vi: 'Hậu c3 đang giữ cùng lúc một Mã và một Xe.',
        },
        why: {
          en: 'Rxb3 removes the knight that also covered a5. After Qxb3 the queen has left rook a5 too.',
          vi: 'Rxb3 loại Mã vốn cũng giữ a5. Sau Qxb3, Hậu cũng rời Xe a5 nốt.',
        },
      },
      {
        id: 'overloaded-pieces-3',
        rating: 1475,
        fen: '1rr3k1/1qQ2p1p/p2Pp1p1/6N1/P2p4/1P3P2/5PKP/2R5 w - - 4 27',
        setupMove: { from: 'd8', to: 'c8' },
        solution: ['c7b7', 'b8b7', 'c1c8'],
        look: {
          en: 'Rook b8 has to protect the queen and the rook next to it.',
          vi: 'Xe b8 phải giữ cả Hậu lẫn Xe bên cạnh.',
        },
        why: {
          en: 'Trade queens on b7. The rook has to take back and leaves c8 to you.',
          vi: 'Đổi Hậu ở b7. Xe buộc phải ăn lại và bỏ c8 cho bạn.',
        },
      },
      {
        id: 'overloaded-pieces-4',
        rating: 1669,
        fen: 'R7/5pp1/pkr4p/8/1p6/7P/b4PP1/2R3K1 w - - 0 34',
        setupMove: { from: 'c4', to: 'a2' },
        solution: ['c1c6', 'b6c6', 'a8a6', 'c6c5', 'a6a2'],
        look: {
          en: 'The black king is the only guard of rook c6 and pawn a6.',
          vi: 'Vua Đen một mình giữ cả Xe c6 lẫn Tốt a6.',
        },
        why: {
          en: 'Rxc6+ drags the king to c6, Rxa6+ takes the pawn with check, and bishop a2 falls at the end.',
          vi: 'Rxc6+ kéo Vua sang c6, Rxa6+ ăn Tốt kèm chiếu, và cuối cùng ăn luôn Tượng a2.',
        },
      },
      {
        id: 'overloaded-pieces-5',
        rating: 1739,
        fen: '6k1/p4rp1/1p1P2R1/8/6Q1/5q1P/7K/8 w - - 0 39',
        setupMove: { from: 'a3', to: 'f3' },
        solution: ['g6g7', 'f7g7', 'g4f3'],
        look: {
          en: 'Your queen is attacked, but rook f7 is protecting more than it can manage.',
          vi: 'Hậu bạn đang bị dọa, nhưng Xe f7 phải giữ nhiều hơn sức của nó.',
        },
        why: {
          en: 'It guards g7 and queen f3. Rxg7+ forces it off the f-file, and the queen has no protection left.',
          vi: 'Nó giữ g7 và Hậu f3. Rxg7+ buộc nó rời cột f, và Hậu không còn ai giữ.',
        },
      },
    ],
  },
  {
    id: 'zwischenzug',
    section: 'fundamental',
    title: 'Zwischenzug',
    subtitle: 'In-between moves',
    concept:
      'Before making an expected recapture, insert a stronger forcing move—such as a check or mate threat—that wins material.',
    lichessAngle: 'intermezzo',
    exercises: [
      {
        id: 'zwischenzug-1',
        rating: 961,
        fen: '3r1rk1/1p3p1p/p1q1pp2/2p5/5P2/1P1P1R2/PBP3PP/4R1K1 w - - 0 21',
        setupMove: { from: 'g7', to: 'f6' },
        solution: ['f3g3', 'g8h8', 'b2f6'],
        look: {
          en: 'You could take back on f6 at once. Is there a check to put in first?',
          vi: 'Bạn có thể ăn lại f6 ngay. Nhưng có nước chiếu nào nên chen vào trước không?',
        },
        why: {
          en: 'Rg3+ first: the king goes to h8, and now the same recapture is mate.',
          vi: 'Rg3+ trước: Vua vào h8, và giờ chính nước ăn lại ấy là chiếu hết.',
        },
      },
      {
        id: 'zwischenzug-2',
        rating: 1332,
        fen: 'r3kb1r/R4ppp/2P2n2/1P6/2n5/4BN2/1P3PPP/5K1R b kq - 0 18',
        setupMove: { from: 'a1', to: 'a7' },
        solution: ['c4e3', 'f2e3', 'a8a7'],
        look: {
          en: 'White has just taken your rook on a7. Before taking back, look at what protects it.',
          vi: 'Trắng vừa ăn Xe bạn ở a7. Trước khi ăn lại, xem quân nào đang giữ nó.',
        },
        why: {
          en: 'Nxe3+ removes the bishop that guards a7, with check. After that you take the rook for free.',
          vi: 'Nxe3+ loại Tượng đang giữ a7, lại kèm chiếu. Sau đó bạn ăn Xe mà không mất gì.',
        },
      },
      {
        id: 'zwischenzug-3',
        rating: 1411,
        fen: 'r4rk1/pp1b1ppp/4p3/3pP3/Q2n1P2/2P5/PP2B1PP/R4RK1 b - - 0 16',
        setupMove: { from: 'd1', to: 'a4' },
        solution: ['d4e2', 'g1f2', 'd7a4'],
        look: {
          en: 'White has just taken your queen on a4. Which capture comes with check first?',
          vi: 'Trắng vừa ăn Hậu bạn ở a4. Có nước ăn nào kèm chiếu trước không?',
        },
        why: {
          en: 'Nxe2+ wins a bishop on the way, and queen a4 is still there for your bishop afterwards.',
          vi: 'Nxe2+ tiện tay lời một Tượng, mà Hậu a4 vẫn còn nguyên để ăn.',
        },
      },
      {
        id: 'zwischenzug-4',
        rating: 1824,
        fen: 'r2qr1k1/ppp3pp/5p2/2bNn2b/4P3/P2P1N1P/1P2QPPB/R4RK1 b - - 0 16',
        setupMove: { from: 'c3', to: 'd5' },
        solution: ['e5f3', 'g2f3', 'd8d5', 'e4d5', 'e8e2'],
        look: {
          en: 'Queen e2 stands on the same file as your rook e8. Use your knight before you take on d5.',
          vi: 'Hậu e2 đứng cùng cột với Xe e8. Dùng Mã trước rồi hãy ăn d5.',
        },
        why: {
          en: 'Nxf3+ takes a knight with check. After the trades on d5 the e-file opens onto the queen.',
          vi: 'Nxf3+ ăn một Mã kèm chiếu. Sau loạt đổi ở d5, cột e mở thẳng vào Hậu.',
        },
      },
      {
        id: 'zwischenzug-5',
        rating: 1903,
        fen: 'r3kb1r/ppp1q1pp/5p2/3N4/3nQB2/5P2/PP3P1P/R3KB1R b KQkq - 0 12',
        setupMove: { from: 'e2', to: 'e4' },
        solution: ['d4f3', 'e1d1', 'e7e4'],
        look: {
          en: 'White has just taken on e4, and that queen is protected by one pawn. Do not take her yet.',
          vi: 'Trắng vừa ăn ở e4, và Hậu đó được đúng một Tốt giữ. Khoan ăn Hậu.',
        },
        why: {
          en: 'Nxf3+ takes that pawn with check. Now the queen on e4 has no protection at all.',
          vi: 'Nxf3+ ăn chính Tốt đó kèm chiếu. Giờ Hậu e4 không còn ai giữ.',
        },
      },
    ],
  },
  {
    id: 'x-ray',
    section: 'fundamental',
    title: 'X-ray',
    subtitle: 'Attacking through an enemy piece',
    concept:
      'A long-range piece can attack or defend a critical square right through an opposing piece standing in between.',
    lichessAngle: 'xRayAttack',
    exercises: [
      {
        id: 'x-ray-1',
        rating: 796,
        fen: '4rrk1/pppN1ppp/2pn4/4R3/1qPP4/1P3Q2/P4PPP/4R1K1 b - - 4 21',
        setupMove: { from: 'c5', to: 'd7' },
        solution: ['b4e1', 'e5e1', 'e8e1'],
        look: {
          en: 'White has two rooks on the e-file. Look past them to e1.',
          vi: 'Trắng có hai Xe trên cột e. Hãy nhìn xuyên qua tới e1.',
        },
        why: {
          en: 'After Qxe1+ Rxe1 the file is open and your rook e8 arrives with mate.',
          vi: 'Sau Qxe1+ Rxe1, cột e mở ra và Xe e8 của bạn vào chiếu hết.',
        },
      },
      {
        id: 'x-ray-2',
        rating: 1290,
        fen: '1N2k3/2p2pp1/p3br2/3P3Q/2P1R3/B7/P5PP/1q1R3K b - - 0 24',
        setupMove: { from: 'c6', to: 'b8' },
        solution: ['f6f1', 'd1f1', 'b1f1'],
        look: {
          en: 'Your queen b1 sees f1 through the rook on d1.',
          vi: 'Hậu b1 của bạn nhìn tới f1 xuyên qua Xe d1.',
        },
        why: {
          en: 'Rf1+ is protected by the queen behind the white rook. When the rook takes, the queen takes with mate.',
          vi: 'Rf1+ được Hậu bảo vệ xuyên qua Xe Trắng. Xe ăn thì Hậu ăn lại và chiếu hết.',
        },
      },
      {
        id: 'x-ray-3',
        rating: 1486,
        fen: 'k3rR2/pp6/3Qq2p/2P5/P3r2P/4p3/1P6/1K6 w - - 4 38',
        setupMove: { from: 'c4', to: 'e6' },
        solution: ['d6d8', 'e8d8', 'f8d8', 'e6c8', 'd8c8'],
        look: {
          en: 'Rook f8 attacks d8 through the black rook. Can you afford to put the queen there?',
          vi: 'Xe f8 đánh vào d8 xuyên qua Xe Đen. Bạn có dám đặt Hậu vào đó?',
        },
        why: {
          en: 'Qd8+ Rxd8 Rxd8+: the rook was already looking at d8, and the block on c8 only delays mate.',
          vi: 'Qd8+ Rxd8 Rxd8+: Xe đã nhìn d8 từ trước, chắn ở c8 chỉ làm chậm chiếu hết.',
        },
      },
      {
        id: 'x-ray-4',
        rating: 1660,
        fen: '4R1r1/1b3p1k/3p2pp/p2q1p2/P4P2/1pQ4P/1B4P1/7K w - - 2 48',
        setupMove: { from: 'a6', to: 'b7' },
        solution: ['c3h8', 'g8h8', 'e8h8'],
        look: {
          en: 'Rook e8 looks along the back rank through rook g8.',
          vi: 'Xe e8 nhìn dọc hàng cuối xuyên qua Xe g8.',
        },
        why: {
          en: 'Queen and bishop share the long diagonal, so Qh8+ is safe. Rxh8 opens the rank for Rxh8 mate.',
          vi: 'Hậu và Tượng cùng nằm trên đường chéo dài nên Qh8+ an toàn. Rxh8 mở hàng cuối cho Rxh8 chiếu hết.',
        },
      },
      {
        id: 'x-ray-5',
        rating: 1987,
        fen: '1r3r1k/5ppp/3q1b2/p7/P5Q1/1n5P/1BPP4/1K1R2R1 w - - 0 27',
        setupMove: { from: 'd4', to: 'b3' },
        solution: ['g4g7', 'f6g7', 'b2g7', 'h8g8', 'g7f6', 'd6g3', 'g1g3'],
        look: {
          en: 'Bishop b2 looks at g7 through bishop f6, and rook g1 looks there too.',
          vi: 'Tượng b2 nhìn g7 xuyên qua Tượng f6, Xe g1 cũng nhìn vào đó.',
        },
        why: {
          en: 'Give the queen on g7. The bishop takes back from behind, and its next move uncovers the rook with check.',
          vi: 'Bỏ Hậu ở g7. Tượng từ phía sau ăn lại, và nước rút tiếp theo của nó mở Xe g1 kèm chiếu.',
        },
      },
    ],
  },
];
