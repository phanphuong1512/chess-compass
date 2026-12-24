import type { TacticTopic } from './types';

// The exercises are positions from real games (Lichess puzzle database, CC0); `rating` is theirs.
export const ADVANCED_TOPICS: TacticTopic[] = [
  {
    id: 'zugzwang',
    section: 'advanced',
    title: 'Zugzwang',
    subtitle: 'Being forced to move',
    concept:
      'In Zugzwang, every legal move damages the opponent’s position—if they could simply pass their turn, they would survive, yet they must move.',
    lichessAngle: 'zugzwang',
    exercises: [
      {
        id: 'zugzwang-1',
        rating: 880,
        fen: '8/8/p7/1p4K1/1P4p1/1P3kP1/8/8 w - - 6 61',
        setupMove: { from: 'e4', to: 'f3' },
        solution: ['g5h4', 'f3e4', 'h4g4'],
        look: {
          en: 'The queenside pawns are locked. Pawn g4 lives only because king f3 protects it.',
          vi: 'Tốt cánh Hậu đều bị khóa. Tốt g4 chỉ sống nhờ Vua f3 giữ.',
        },
        why: {
          en: 'Kh4 attacks g4 and protects g3. Black has only king moves left, and each of them gives up g4.',
          vi: 'Kh4 đánh g4 và giữ g3. Đen chỉ còn nước Vua, mà đi đâu cũng mất g4.',
        },
      },
      {
        id: 'zugzwang-2',
        rating: 1168,
        fen: '8/8/1k3p1p/6p1/Pp4P1/1K3P1P/8/8 b - - 4 43',
        setupMove: { from: 'c2', to: 'b3' },
        solution: ['b6a5', 'b3c4', 'a5a4'],
        look: {
          en: 'The king on b3 holds pawn a4 for the moment. Attack it and hand over the move.',
          vi: 'Vua b3 tạm giữ Tốt a4. Tấn công nó rồi nhường lượt đi.',
        },
        why: {
          en: 'After Ka5 White would love to pass. A king move gives up a4, and a pawn move gives up a pawn.',
          vi: 'Sau Ka5, Trắng chỉ ước được bỏ lượt. Đi Vua thì mất a4, đi Tốt thì mất Tốt.',
        },
      },
      {
        id: 'zugzwang-3',
        rating: 1533,
        fen: '8/5k2/3Kp1p1/8/5PP1/8/8/8 b - - 2 65',
        setupMove: { from: 'e5', to: 'd6' },
        solution: ['f7f6', 'd6c6', 'e6e5'],
        look: {
          en: 'Step next to your e6-pawn and ask White where the king will go.',
          vi: 'Bước tới cạnh Tốt e6 rồi xem Vua Trắng đi đâu.',
        },
        why: {
          en: 'Kf6 protects e6 and White has to loosen the grip. Then e5 breaks through.',
          vi: 'Kf6 giữ e6 và Trắng buộc phải nới tay. Khi đó e5 đột phá.',
        },
      },
      {
        id: 'zugzwang-4',
        rating: 1801,
        fen: '8/8/5k2/p2p1p1p/P2P2pP/4KPP1/8/8 w - - 3 41',
        setupMove: { from: 'e6', to: 'f6' },
        solution: ['f3g4', 'f5g4', 'e3f4', 'f6g6', 'f4e5'],
        look: {
          en: 'First fix the pawns, then take the opposition.',
          vi: 'Khóa Tốt trước, rồi giành thế đối Vua.',
        },
        why: {
          en: 'After the trade on g4 king f4 faces king f6. Black must step aside, and e5 opens for you.',
          vi: 'Sau khi đổi ở g4, Vua f4 đối mặt Vua f6. Đen phải tránh ra, và ô e5 mở cho bạn.',
        },
      },
      {
        id: 'zugzwang-5',
        rating: 1933,
        fen: '8/8/7p/p5p1/6P1/kP5P/2K5/8 w - - 4 52',
        setupMove: { from: 'b4', to: 'a3' },
        solution: ['c2c3', 'a3a2', 'b3b4', 'a5b4', 'c3b4'],
        look: {
          en: 'The black king is trapped on the a-file. Keep it there for one more move.',
          vi: 'Vua Đen bị nhốt ở cột a. Giữ nó ở đó thêm một nước.',
        },
        why: {
          en: 'Kc3 leaves only Ka2. Then b4 trades your pawn for the a-pawn and your king reaches the kingside first.',
          vi: 'Kc3 chỉ chừa Ka2. Rồi b4 đổi Tốt lấy Tốt a, và Vua bạn tới cánh Vua trước.',
        },
      },
    ],
  },
  {
    id: 'interference',
    section: 'advanced',
    title: 'Interference',
    subtitle: 'Interpose a piece to great effect',
    concept:
      'Interference jams a piece onto the intersection of two enemy defensive lines, severing communication between defenders.',
    lichessAngle: 'interference',
    exercises: [
      {
        id: 'interference-1',
        rating: 1031,
        fen: 'r2q3r/pp3p1k/2bp4/3npP1p/4B1pb/P1P3Q1/1P2N1PN/3R1RK1 w - - 0 28',
        setupMove: { from: 'f6', to: 'h4' },
        solution: ['f5f6', 'h7g8', 'g3h4'],
        look: {
          en: 'Queen d8 protects bishop h4 along a diagonal. Your f-pawn can cut it.',
          vi: 'Hậu d8 giữ Tượng h4 theo đường chéo. Tốt f của bạn cắt được đường đó.',
        },
        why: {
          en: 'f6+ closes the diagonal and opens bishop e4 onto the king. The check wins the time to take h4.',
          vi: 'f6+ khóa đường chéo và mở Tượng e4 vào Vua. Nước chiếu cho bạn thời gian ăn h4.',
        },
      },
      {
        id: 'interference-2',
        rating: 1312,
        fen: 'r3k2r/1p1b1ppp/p3p1n1/2qpP3/6PP/P2B1N2/5P2/R1BQK2R b KQkq - 1 17',
        setupMove: { from: 'd4', to: 'f3' },
        solution: ['c5c3', 'c1d2', 'c3d3'],
        look: {
          en: 'Queen d1 guards bishop d3. Make White block that file himself.',
          vi: 'Hậu d1 giữ Tượng d3. Hãy bắt Trắng tự chặn cột đó.',
        },
        why: {
          en: 'Qc3+ forces a block on d2, and the queen on d1 can no longer see d3.',
          vi: 'Qc3+ buộc Trắng chắn ở d2, và Hậu d1 không còn nhìn thấy d3.',
        },
      },
      {
        id: 'interference-3',
        rating: 1426,
        fen: 'r4rk1/pp1n1pp1/2p5/5bqN/3P4/2P2Q2/P4BPP/R4RK1 b - - 0 19',
        setupMove: { from: 'f4', to: 'h5' },
        solution: ['f5g4', 'f3g3', 'g5h5'],
        look: {
          en: 'Knight h5 hangs on one thread: the queen on f3.',
          vi: 'Mã h5 chỉ nhờ một sợi dây: Hậu ở f3.',
        },
        why: {
          en: 'Bg4 steps on the line and attacks the queen as well. She must move and the knight is lost.',
          vi: 'Bg4 đứng chắn ngay trên đường đó, lại dọa luôn Hậu. Hậu phải chạy và Mã mất.',
        },
      },
      {
        id: 'interference-4',
        rating: 1726,
        fen: 'r2q1rk1/pppb1pBp/2n3p1/6n1/8/1P2P3/P1PPB1PP/1R1Q1RK1 w - - 0 14',
        setupMove: { from: 'e4', to: 'g5' },
        solution: ['g7f6', 'd8e8', 'f6g5'],
        look: {
          en: 'Knight g5 is protected from d8. Which square on that diagonal can your bishop use?',
          vi: 'Mã g5 được giữ từ d8. Tượng của bạn vào được ô nào trên đường chéo ấy?',
        },
        why: {
          en: 'Bf6 cuts the line and hits the queen. When she moves, the bishop takes g5.',
          vi: 'Bf6 cắt đường và đánh vào Hậu. Hậu tránh thì Tượng ăn g5.',
        },
      },
      {
        id: 'interference-5',
        rating: 1735,
        fen: 'rr4k1/4q1p1/4p2p/p2b1p2/R2P4/2P2N2/1PQ2PPP/5RK1 b - - 3 22',
        setupMove: { from: 'e1', to: 'g1' },
        solution: ['d5b3', 'c2c1', 'b3a4'],
        look: {
          en: 'Rook a4 is protected by queen c2. There is exactly one square between them.',
          vi: 'Xe a4 được Hậu c2 giữ. Giữa chúng có đúng một ô.',
        },
        why: {
          en: 'Bb3 lands on it and attacks both. White saves the queen and loses the rook.',
          vi: 'Bb3 rơi đúng vào ô đó và đánh cả hai. Trắng cứu Hậu thì mất Xe.',
        },
      },
    ],
  },
  {
    id: 'greek-gift',
    section: 'advanced',
    title: 'Greek gift',
    subtitle: 'Study the greek gift sacrifice',
    concept:
      'The Greek Gift sacrifices a bishop on h7 (or h2 for Black) with check against a castled king, followed by Ng5+ and Qh5 to launch a decisive mating attack.',
    lichessAngle: 'kingsideAttack',
    exercises: [
      {
        id: 'greek-gift-1',
        rating: 1180,
        fen: 'r3k2r/2pq1ppp/p1nb4/1p1Q4/3N4/4P3/PP3PPP/R1B2RK1 b kq - 2 14',
        setupMove: { from: 'f3', to: 'd4' },
        solution: ['d6h2', 'g1h2', 'd7d5'],
        look: {
          en: 'The bishop on d6 blocks your queen’s view of d5. Let it go with check.',
          vi: 'Tượng d6 đang che tầm nhìn từ d7 tới d5. Cho nó đi kèm chiếu.',
        },
        why: {
          en: 'Bxh2+ must be taken, and the d-file is open: your queen takes queen d5. The sacrifice works because of what stands behind the bishop.',
          vi: 'Bxh2+ buộc phải ăn, và cột d mở ra: Hậu bạn ăn Hậu d5. Đòn thí hay nhờ quân đứng sau Tượng.',
        },
      },
      {
        id: 'greek-gift-2',
        rating: 1262,
        fen: 'r1b2rk1/ppp1qppp/2n1p3/1Q6/8/2PB1N2/P4PPP/R4RK1 w - - 10 16',
        setupMove: { from: 'e8', to: 'g8' },
        solution: ['d3h7', 'g8h7', 'b5h5', 'h7g8', 'f3g5', 'e7g5', 'h5g5'],
        look: {
          en: 'Queen b5 looks along the fifth rank to h5, and knight f3 is close to g5.',
          vi: 'Hậu b5 nhìn dọc hàng 5 tới h5, còn Mã f3 ở gần g5.',
        },
        why: {
          en: 'Bxh7+ Kxh7 Qh5+ and Ng5 threatens mate on h7. Black can only stop it by giving up the queen.',
          vi: 'Bxh7+ Kxh7 Qh5+ rồi Ng5 dọa chiếu hết ở h7. Đen chỉ đỡ được bằng cách bỏ Hậu.',
        },
      },
      {
        id: 'greek-gift-3',
        rating: 1652,
        fen: 'r3r1k1/ppp2ppp/5q2/3Pn3/2N2b2/PP2P3/1B2QPPP/R4RK1 b - - 2 16',
        setupMove: { from: 'e1', to: 'g1' },
        solution: ['f4h2', 'g1h2', 'f6h4', 'h2g1', 'e5g4'],
        look: {
          en: 'Queen f6 can reach h4, knight e5 can reach g4. Which square do they both aim at?',
          vi: 'Hậu f6 tới được h4, Mã e5 tới được g4. Cả hai cùng nhắm ô nào?',
        },
        why: {
          en: 'After Bxh2+ the queen comes to h4 with check and the knight to g4. White cannot hold h2.',
          vi: 'Sau Bxh2+, Hậu vào h4 kèm chiếu và Mã vào g4. Trắng không giữ nổi h2.',
        },
      },
      {
        id: 'greek-gift-4',
        rating: 1676,
        fen: 'r1b2rk1/pp1pnppp/4p3/q3P3/5B2/2bBQN2/P1P2PPP/3R1RK1 w - - 2 15',
        setupMove: { from: 'c6', to: 'e7' },
        solution: ['d3h7', 'g8h7', 'f3g5', 'h7g8', 'e3h3'],
        look: {
          en: 'Knight e7 has left f6 empty and your knight can go to g5. All the parts are there.',
          vi: 'Không có Mã Đen ở f6, và Mã bạn lên được g5. Đủ bộ rồi.',
        },
        why: {
          en: 'Bxh7+, Ng5+, and the queen comes from e3 to h3. Mate on h7 can only be delayed at a high price.',
          vi: 'Bxh7+, Ng5+, rồi Hậu từ e3 sang h3. Đen chỉ có thể trì hoãn chiếu hết ở h7 với giá rất đắt.',
        },
      },
      {
        id: 'greek-gift-5',
        rating: 1692,
        fen: 'r4rk1/1b3ppp/p3p3/1pb5/3q4/3B4/PPP1QPPP/3RR1K1 w - - 0 17',
        setupMove: { from: 'd5', to: 'd4' },
        solution: ['d3h7', 'g8h7', 'd1d4', 'c5d4', 'e2d3', 'h7g8', 'd3d4'],
        look: {
          en: 'Queen d4 has taken a piece of yours. Open the d-file with check and keep a second fork ready.',
          vi: 'Hậu Đen đang ở d4. Mở cột d kèm chiếu và để dành một đòn bắt đôi nữa.',
        },
        why: {
          en: 'Bxh7+ wins the queen on d4 for a rook, and Qd3+ then hits king h7 and bishop d4 together.',
          vi: 'Bxh7+ giúp Xe ăn Hậu d4, rồi Qd3+ bắt đôi Vua h7 và Tượng d4.',
        },
      },
    ],
  },
  {
    id: 'deflection',
    section: 'advanced',
    title: 'Deflection',
    subtitle: 'Distracting a defender',
    concept:
      'Deflection forces an opponent’s key defender away from its duty by attacking or sacrificing on a square it is forced to answer.',
    lichessAngle: 'deflection',
    exercises: [
      {
        id: 'deflection-1',
        rating: 914,
        fen: 'r7/8/3R3p/P5pk/8/P6P/6PK/4b3 w - - 6 42',
        setupMove: { from: 'g6', to: 'h5' },
        solution: ['g2g4', 'h5h4', 'd6h6'],
        look: {
          en: 'King h5 has to protect pawn h6. Drive it one square forward.',
          vi: 'Vua h5 phải giữ Tốt h6. Đẩy nó lên một ô.',
        },
        why: {
          en: 'g4+ forces Kh4, and Rxh6 is mate because the king no longer guards the pawn.',
          vi: 'g4+ buộc Kh4, và Rxh6 chiếu hết vì Vua không còn giữ Tốt.',
        },
      },
      {
        id: 'deflection-2',
        rating: 1329,
        fen: '1R6/3r1pk1/3p2p1/4p3/3r2Pn/5P1P/5Q1K/8 b - - 2 46',
        setupMove: { from: 'b2', to: 'f2' },
        solution: ['d4d2', 'f2d2', 'h4f3', 'h2g2', 'f3d2'],
        look: {
          en: 'Queen f2 watches f3. Offer her something on the second rank.',
          vi: 'Hậu f2 đang canh f3. Hãy mời nó một món ở hàng 2.',
        },
        why: {
          en: 'Rd2 pins the queen to her king, so she must take. Then Nxf3+ forks king and queen.',
          vi: 'Rd2 giằng Hậu với Vua nên Hậu phải ăn. Rồi Nxf3+ bắt đôi Vua và Hậu.',
        },
      },
      {
        id: 'deflection-3',
        rating: 1387,
        fen: '3r2k1/5p1p/Q2R1qp1/1p6/8/2P5/PP3rPP/3R2K1 b - - 0 27',
        setupMove: { from: 'd3', to: 'd6' },
        solution: ['d8d6', 'a6d6', 'f2f1', 'd1f1', 'f6d6'],
        look: {
          en: 'Trade on d6 first. Which piece will hold the queen there, and what else must it do?',
          vi: 'Đổi ở d6 trước. Quân nào sẽ giữ Hậu ở đó, và nó còn việc gì khác?',
        },
        why: {
          en: 'Rook d1 has to protect queen d6 and the first rank. Rf1+ takes it away from the d-file.',
          vi: 'Xe d1 phải giữ cả Hậu d6 lẫn hàng 1. Rf1+ kéo nó khỏi cột d.',
        },
      },
      {
        id: 'deflection-4',
        rating: 1643,
        fen: '3r1r2/6kp/p3B1p1/1p3pQ1/4b3/6R1/PP4PP/3qR2K w - - 3 29',
        setupMove: { from: 'd4', to: 'd1' },
        solution: ['g5e7', 'g7h8', 'e7f8', 'd8f8', 'e1d1'],
        look: {
          en: 'Black has just brought the queen to d1. Only rook d8 protects her.',
          vi: 'Đen vừa đưa Hậu tới d1. Chỉ Xe d8 bảo vệ nó.',
        },
        why: {
          en: 'Qe7+ and Qxf8+ force that rook to take on f8. The d-file is empty and rook e1 takes the queen.',
          vi: 'Qe7+ rồi Qxf8+ buộc Xe đó phải ăn ở f8. Cột d trống và Xe e1 ăn Hậu.',
        },
      },
      {
        id: 'deflection-5',
        rating: 1756,
        fen: '4kbnr/p2bqppp/Q7/1B2p3/1n6/4B3/PrP2PPP/RN2K2R w KQk - 2 15',
        setupMove: { from: 'c6', to: 'b4' },
        solution: ['a6c8', 'e7d8', 'b5d7', 'e8e7', 'e3c5', 'e7f6', 'c8d8'],
        look: {
          en: 'Every move is a check. Pull the defenders apart one after another.',
          vi: 'Nước nào cũng là chiếu. Kéo từng quân phòng thủ rời nhau.',
        },
        why: {
          en: 'The queen has to come to d8, the king has to leave her side after two bishop checks, and then she falls.',
          vi: 'Hậu buộc phải về d8, Vua bị hai Tượng chiếu phải rời cạnh Hậu, và Hậu mất.',
        },
      },
    ],
  },
  {
    id: 'attraction',
    section: 'advanced',
    title: 'Attraction',
    subtitle: 'Lure a piece to a bad square',
    concept:
      'Attraction uses a sacrifice to pull an enemy piece (often the king or queen) onto an exposed square where a fork, skewer, or mate awaits.',
    lichessAngle: 'attraction',
    exercises: [
      {
        id: 'attraction-1',
        rating: 970,
        fen: '3Q4/p4qrk/8/8/8/3PR3/PPP2PpP/6K1 b - - 2 27',
        setupMove: { from: 'e1', to: 'e3' },
        solution: ['f7f2', 'g1f2', 'g2g1q'],
        look: {
          en: 'Your g-pawn is one step from queening. Which square must the king leave?',
          vi: 'Tốt g còn một bước là phong Hậu. Vua phải rời ô nào?',
        },
        why: {
          en: 'Qxf2+ pulls the king off g1, and the pawn promotes there with check.',
          vi: 'Qxf2+ lôi Vua khỏi g1, và Tốt phong cấp ở đó kèm chiếu.',
        },
      },
      {
        id: 'attraction-2',
        rating: 1331,
        fen: '8/3r4/p5kp/1p1b1q2/3PpQ2/1P4P1/5P2/3R1BK1 w - - 2 36',
        setupMove: { from: 'e6', to: 'f5' },
        solution: ['f4f5', 'g6f5', 'f1h3', 'f5f6', 'h3d7'],
        look: {
          en: 'Trade queens so that the king and rook d7 end up on one diagonal.',
          vi: 'Đổi Hậu sao cho Vua và Xe d7 rơi vào cùng một đường chéo.',
        },
        why: {
          en: 'The king takes on f5, bishop h3 checks it, and rook d7 is behind it.',
          vi: 'Vua ăn ở f5, Tượng h3 chiếu, và Xe d7 đứng ngay phía sau.',
        },
      },
      {
        id: 'attraction-3',
        rating: 1464,
        fen: 'r1b2rk1/pp1n2p1/4q1P1/3pP3/1n1P4/8/PP3PP1/2RQK2R w K - 0 19',
        setupMove: { from: 'b6', to: 'e6' },
        solution: ['h1h8', 'g8h8', 'd1h5', 'h8g8', 'h5h7'],
        look: {
          en: 'Pawn g6 already guards h7. Bring the king to the h-file.',
          vi: 'Tốt g6 đã giữ h7. Hãy kéo Vua vào cột h.',
        },
        why: {
          en: 'Rh8+ Kxh8 gives the queen h5 with check, and Qh7 is mate.',
          vi: 'Rh8+ Kxh8 cho Hậu vào h5 kèm chiếu, và Qh7 chiếu hết.',
        },
      },
      {
        id: 'attraction-4',
        rating: 1583,
        fen: '6k1/p1R3b1/1p4pp/2B2p2/4p1P1/P3P2P/1r3P2/6K1 w - - 0 35',
        setupMove: { from: 'b7', to: 'b6' },
        solution: ['c7g7', 'g8g7', 'c5d4', 'g7f7', 'd4b2'],
        look: {
          en: 'Bishop c5 would like to fork g7 and b2. The king is not on g7 yet.',
          vi: 'Tượng c5 muốn đánh cả g7 lẫn b2. Nhưng Vua chưa ở g7.',
        },
        why: {
          en: 'Rxg7+ brings it there. Bd4+ then hits king and rook b2 on one diagonal.',
          vi: 'Rxg7+ kéo nó tới đó. Bd4+ đánh Vua và Xe b2 trên cùng đường chéo.',
        },
      },
      {
        id: 'attraction-5',
        rating: 1855,
        fen: '2rqk2r/pp3pp1/2nbp3/2ppN3/3PNP2/2PBPQp1/PP4P1/R1B2RK1 b k - 0 13',
        setupMove: { from: 'd2', to: 'e4' },
        solution: ['h8h1', 'g1h1', 'd8h4', 'h1g1', 'h4h2'],
        look: {
          en: 'Pawn g3 covers h2 and f2. How does the queen get to the h-file with check?',
          vi: 'Tốt g3 giữ h2 và f2. Làm sao Hậu vào cột h kèm chiếu?',
        },
        why: {
          en: 'Rh1+ gives up the rook to put the king on the h-file. Qh4+ and Qh2 mate follow.',
          vi: 'Rh1+ bỏ Xe để đặt Vua lên cột h. Tiếp theo là Qh4+ và Qh2 chiếu hết.',
        },
      },
    ],
  },
  {
    id: 'under-promotion',
    section: 'advanced',
    title: 'Underpromotion',
    subtitle: 'Promote - but not to a queen!',
    concept:
      'Sometimes promoting to a knight, rook, or bishop is the only winning move—either delivering an immediate knight fork/check or avoiding stalemate.',
    lichessAngle: 'underPromotion',
    exercises: [
      {
        id: 'under-promotion-1',
        rating: 627,
        fen: '6k1/5p2/p7/8/7P/P4Q2/1PK1p3/8 b - - 0 53',
        setupMove: { from: 'c3', to: 'f3' },
        solution: ['e2e1n', 'c2c3', 'e1f3'],
        look: {
          en: 'A new queen would face the old one. What does a knight on e1 attack?',
          vi: 'Phong Hậu thì hai Hậu nhìn nhau. Còn Mã ở e1 đánh vào đâu?',
        },
        why: {
          en: 'e1=N+ forks king c2 and queen f3.',
          vi: 'e1=N+ bắt đôi Vua c2 và Hậu f3.',
        },
      },
      {
        id: 'under-promotion-2',
        rating: 1134,
        fen: '8/r1p2ppk/p6p/np6/3R1P2/2P1Q2P/PP2p2K/5R2 b - - 0 30',
        setupMove: { from: 'c1', to: 'e3' },
        solution: ['e2f1n', 'h2g2', 'f1e3'],
        look: {
          en: 'You take on f1 and promote. Think of king h2 and queen e3.',
          vi: 'Bạn ăn f1 và phong cấp. Hãy để ý Vua h2 và Hậu e3.',
        },
        why: {
          en: 'exf1=N+ checks and attacks the queen in the same move.',
          vi: 'exf1=N+ vừa chiếu vừa đánh Hậu trong một nước.',
        },
      },
      {
        id: 'under-promotion-3',
        rating: 1406,
        fen: '8/8/8/k7/1n3Q2/1K6/p1r5/8 b - - 3 55',
        setupMove: { from: 'b2', to: 'b3' },
        solution: ['a2a1n', 'b3a3', 'c2a2'],
        look: {
          en: 'The king on b3 must be checked, or White’s queen decides. Which promotion checks?',
          vi: 'Phải chiếu Vua b3, nếu không Hậu Trắng sẽ quyết định. Phong quân nào thì chiếu?',
        },
        why: {
          en: 'A queen on a1 gives no check, a knight does. After Ka3 the rook mates on a2.',
          vi: 'Hậu ở a1 không chiếu được, còn Mã thì có. Sau Ka3, Xe chiếu hết ở a2.',
        },
      },
      {
        id: 'under-promotion-4',
        rating: 2019,
        fen: '2r5/kp3R1r/P1bqp3/2bp4/8/8/6PP/R6K w - - 0 33',
        setupMove: { from: 'h8', to: 'h7' },
        solution: ['a6b7', 'c5a3', 'b7c8n', 'a7b8', 'c8d6', 'h7f7', 'd6f7'],
        look: {
          en: 'Open the a-file with check, then promote to the piece that keeps the attack going.',
          vi: 'Mở cột a kèm chiếu, rồi phong quân nào giữ được đà tấn công.',
        },
        why: {
          en: 'bxc8=N+ checks again, takes d6 next and from there protects rook f7. A queen on c8 would give no check.',
          vi: 'bxc8=N+ chiếu tiếp, nước sau ăn d6 và từ đó giữ luôn Xe f7. Phong Hậu ở c8 thì không có nước chiếu.',
        },
      },
      {
        id: 'under-promotion-5',
        rating: 2201,
        fen: '8/pp2P1kp/2p2r2/2b1Q1p1/4b3/5qP1/PPP3NP/R6K w - - 3 32',
        setupMove: { from: 'g6', to: 'e4' },
        solution: ['e7e8n', 'g7f7', 'e5f6', 'f3f6', 'e8f6'],
        look: {
          en: 'You are being mated on g2 or h2, so every move must be a check.',
          vi: 'Bạn sắp bị chiếu hết, nên nước nào cũng phải là chiếu.',
        },
        why: {
          en: 'e8=N+ checks and attacks f6. After the queens go on f6, the new knight takes last.',
          vi: 'e8=N+ chiếu và đánh vào f6. Sau khi đổi Hậu ở f6, Mã mới ăn cuối cùng.',
        },
      },
    ],
  },
  {
    id: 'desperado',
    section: 'advanced',
    title: 'Desperado',
    subtitle: 'A piece is lost, but it can still help',
    concept:
      'When a piece is doomed to fall anyway, a desperado sells its life for the highest possible price before disappearing.',
    lichessAngle: 'sacrifice',
    exercises: [
      {
        id: 'desperado-1',
        rating: 754,
        fen: '3rr1k1/1p3pb1/p1p4p/5b2/P1PPRp2/1P3N1P/2B2KP1/3R4 w - - 2 27',
        setupMove: { from: 'e6', to: 'f5' },
        solution: ['e4e8', 'd8e8', 'c2f5'],
        look: {
          en: 'Rook e4 is attacked by bishop f5. It will not be saved for free, so sell it.',
          vi: 'Xe e4 đang bị Tượng f5 tấn công. Đừng rút, hãy bán nó.',
        },
        why: {
          en: 'Rxe8+ takes a whole rook with check first. After Rxe8 bishop c2 takes on f5.',
          vi: 'Rxe8+ ăn trước cả một Xe kèm chiếu. Sau Rxe8, Tượng c2 ăn f5.',
        },
      },
      {
        id: 'desperado-2',
        rating: 1085,
        fen: '5rk1/3b1pbp/pp2p1p1/3qN3/P2PQ3/1P6/1B3PPP/2R3K1 w - - 1 21',
        setupMove: { from: 'd6', to: 'd5' },
        solution: ['e4d5', 'e6d5', 'e5d7'],
        look: {
          en: 'Queens attack each other, and bishop d7 is loose. In which order?',
          vi: 'Hai Hậu đang nhìn nhau, và Tượng d7 không ai giữ. Thứ tự nào đúng?',
        },
        why: {
          en: 'Nxd7 at once loses your queen. Trade her first, and then the knight takes d7.',
          vi: 'Nxd7 ngay thì mất Hậu. Đổi Hậu trước, rồi Mã ăn d7.',
        },
      },
      {
        id: 'desperado-3',
        rating: 1380,
        fen: '1r2kb1r/4pppp/2pp1n2/3N4/p3qP2/1P6/P1PBQ1PP/1K1R3R w k - 0 15',
        setupMove: { from: 'b4', to: 'e4' },
        solution: ['d5f6', 'g7f6', 'e2e4'],
        look: {
          en: 'Knight d5 is attacked and so are both queens. Let the knight go down with a check.',
          vi: 'Mã d5 bị dọa, hai Hậu cũng nhìn nhau. Cho Mã hy sinh kèm nước chiếu.',
        },
        why: {
          en: 'Nxf6+ takes a knight on its way out. Black has to take back, and you take the queen.',
          vi: 'Nxf6+ ra đi mà lấy theo một Mã. Đen buộc phải ăn lại, và bạn ăn Hậu.',
        },
      },
      {
        id: 'desperado-4',
        rating: 1558,
        fen: '6k1/pp1nr1p1/2p1q1pp/4p3/4QrP1/2P2N2/PP2RP2/3R2K1 w - - 1 26',
        setupMove: { from: 'f5', to: 'f4' },
        solution: ['e4f4', 'e5f4', 'e2e6', 'e7e6', 'd1d7'],
        look: {
          en: 'Your queen is attacked by rook f4. Count what she can take with her.',
          vi: 'Hậu bạn bị Xe f4 tấn công. Đếm xem nó mang theo được gì.',
        },
        why: {
          en: 'Qxf4 exf4 opens the e-file, Rxe6 takes the queen back, and Rxd7 adds a knight.',
          vi: 'Qxf4 exf4 mở cột e, Rxe6 lấy lại Hậu, và Rxd7 thêm một Mã.',
        },
      },
      {
        id: 'desperado-5',
        rating: 1636,
        fen: '3r2k1/ppp2p1p/6p1/5b2/3q4/1Pr1NP2/P1P1Q1PP/2RR2K1 b - - 10 21',
        setupMove: { from: 'f1', to: 'd1' },
        solution: ['d4e3', 'e2e3', 'd8d1', 'c1d1', 'c3e3'],
        look: {
          en: 'Queen d4 is attacked by a rook. Sell her for as much as possible, with check.',
          vi: 'Hậu d4 bị Xe tấn công. Bán nó đắt nhất có thể, kèm chiếu.',
        },
        why: {
          en: 'Qxe3+ takes a knight, Rxd1+ takes a rook with check, and Rxe3 takes the queen.',
          vi: 'Qxe3+ ăn Mã, Rxd1+ ăn Xe kèm chiếu, rồi Rxe3 ăn Hậu.',
        },
      },
    ],
  },
  {
    id: 'counter-check',
    section: 'advanced',
    title: 'Counter-check',
    subtitle: 'Respond to a check with a check',
    concept:
      'Instead of passively retreating when your king is checked, block or step out in a way that puts the enemy king in check—flipping the initiative.',
    lichessAngle: 'defensiveMove',
    exercises: [
      {
        id: 'counter-check-1',
        rating: 1019,
        fen: '8/3Q4/6pp/5p1k/4qP2/3p2PK/7P/8 w - - 0 44',
        setupMove: { from: 'g7', to: 'g6' },
        solution: ['g3g4', 'f5g4', 'd7g4'],
        look: {
          en: 'Your king is close to danger, but king h5 is worse. Start with a pawn check.',
          vi: 'Vua bạn cũng nguy, nhưng Vua h5 còn tệ hơn. Bắt đầu bằng chiếu Tốt.',
        },
        why: {
          en: 'g4+ is answered by a check, fxg4+, and you answer that one with Qxg4 mate.',
          vi: 'g4+ bị đáp lại bằng nước chiếu fxg4+, và bạn trả lời bằng Qxg4 chiếu hết.',
        },
      },
      {
        id: 'counter-check-2',
        rating: 1047,
        fen: 'r6k/ppq3bp/3Q2p1/5b2/4N3/2P4P/PPB3PK/R1B5 b - - 0 23',
        setupMove: { from: 'e5', to: 'd6' },
        solution: ['g7e5', 'd6e5', 'c7e5'],
        look: {
          en: 'White has just taken on d6 and attacks your queen. Give a check that also gets in the way.',
          vi: 'Trắng vừa ăn ở d6 và dọa Hậu bạn. Tìm nước vừa chiếu vừa chắn.',
        },
        why: {
          en: 'Be5+ stops everything. White can only trade on e5 with check, and you take back with check.',
          vi: 'Be5+ chặn đứng tất cả. Trắng chỉ còn đổi ở e5 kèm chiếu, và bạn ăn lại cũng kèm chiếu.',
        },
      },
      {
        id: 'counter-check-3',
        rating: 1469,
        fen: '6r1/pp6/6kp/3Q4/2P1BPK1/1P1Pq3/P7/8 b - - 2 33',
        setupMove: { from: 'g2', to: 'e4' },
        solution: ['g6f6', 'd5g8', 'e3g1', 'g4f3', 'g1g8'],
        look: {
          en: 'You are in check, and your rook g8 stands behind your king.',
          vi: 'Bạn đang bị chiếu, và Xe g8 đứng ngay sau Vua mình.',
        },
        why: {
          en: 'Kf6+ leaves the check and gives one from g8. Queen d5 takes the rook, and Qg1+ skewers king and queen.',
          vi: 'Kf6+ vừa thoát chiếu vừa mở Xe chiếu lại. Hậu ăn Xe g8 thì Qg1+ xiên Vua và Hậu.',
        },
      },
      {
        id: 'counter-check-4',
        rating: 1674,
        fen: '2r1kr2/3R3Q/p1B3p1/4p1q1/8/1P6/P1p2PPP/2K5 w - - 1 29',
        setupMove: { from: 'd8', to: 'g5' },
        solution: ['d7d2', 'c8c6', 'h7d7'],
        look: {
          en: 'Queen g5 checks you along the diagonal. Which of your pieces can block and open bishop c6 at once?',
          vi: 'Hậu g5 chiếu bạn theo đường chéo. Quân nào vừa chắn được vừa mở đường cho Tượng c6?',
        },
        why: {
          en: 'Rd2+ steps in front of the check and uncovers the bishop. Black takes on c6, and queen h7 mates on d7.',
          vi: 'Rd2+ vừa chắn chiếu vừa mở Tượng chiếu lại. Đen ăn ở c6, và Hậu h7 chiếu hết ở d7.',
        },
      },
      {
        id: 'counter-check-5',
        rating: 1804,
        fen: '8/5R2/P1kp3N/1p2p3/4P3/2KP4/1r4q1/R2Q4 b - - 0 34',
        setupMove: { from: 'a5', to: 'a6' },
        solution: ['b5b4', 'c3c4', 'd6d5', 'e4d5', 'g2d5'],
        look: {
          en: 'Pawns can check too. Leave the king only one road.',
          vi: 'Tốt cũng chiếu được. Chừa cho Vua đúng một lối.',
        },
        why: {
          en: 'b4+ and d5+ drive the king into the centre. exd5 is check, and Qxd5 answers it with mate.',
          vi: 'b4+ và d5+ dồn Vua ra giữa. exd5 là chiếu, và Qxd5 đáp lại bằng chiếu hết.',
        },
      },
    ],
  },
  {
    id: 'undermining',
    section: 'advanced',
    title: 'Undermining',
    subtitle: 'Remove the defending piece',
    concept:
      'Undermining directly captures the defender holding a critical piece or square together, causing the remaining defenses to collapse.',
    lichessAngle: 'capturingDefender',
    exercises: [
      {
        id: 'undermining-1',
        rating: 936,
        fen: 'rn4k1/p3qppp/1ppb4/8/3PQB2/2N4P/PP3PP1/R5K1 b - - 2 16',
        setupMove: { from: 'c1', to: 'f4' },
        solution: ['e7e4', 'c3e4', 'd6f4'],
        look: {
          en: 'Bishop f4 is protected by one piece only. Trade it off.',
          vi: 'Tượng f4 chỉ có một quân giữ. Hãy đổi quân đó đi.',
        },
        why: {
          en: 'Queen e4 was the guard. After Qxe4 Nxe4 bishop f4 is free to take.',
          vi: 'Hậu e4 là quân giữ. Sau Qxe4 Nxe4, Tượng f4 bị ăn không.',
        },
      },
      {
        id: 'undermining-2',
        rating: 1093,
        fen: 'r3kb1r/pp1n1ppp/4pn2/2pq2B1/3P2b1/2P2N2/PP2BPPP/RN1Q1RK1 b kq - 1 8',
        setupMove: { from: 'c1', to: 'g5' },
        solution: ['g4f3', 'e2f3', 'd5g5'],
        look: {
          en: 'Bishop g5 leans on the knight on f3.',
          vi: 'Tượng g5 đang dựa vào Mã f3.',
        },
        why: {
          en: 'Take the knight first. White takes back, and g5 has lost its support.',
          vi: 'Ăn Mã trước. Trắng ăn lại, và g5 mất chỗ dựa.',
        },
      },
      {
        id: 'undermining-3',
        rating: 1487,
        fen: '1k5r/8/1qn5/4pQ1p/pb1r1p2/7P/P4PPB/R1R3K1 w - - 0 30',
        setupMove: { from: 'e7', to: 'b4' },
        solution: ['c1c6', 'b6c6', 'f5e5', 'c6d6', 'e5h8'],
        look: {
          en: 'Pawn e5 and rook h8 stand on one diagonal. Who protects e5?',
          vi: 'Tốt e5 và Xe h8 nằm trên một đường chéo. Ai giữ e5?',
        },
        why: {
          en: 'Knight c6 did. Rxc6 removes it, Qxe5+ checks, and the block on d6 leaves rook h8 alone.',
          vi: 'Mã c6 giữ nó. Rxc6 loại Mã, Qxe5+ chiếu, và khi Đen chắn ở d6 thì Xe h8 bơ vơ.',
        },
      },
      {
        id: 'undermining-4',
        rating: 1581,
        fen: 'r4rk1/pp3ppp/1np1pn2/4N2q/Pb1P4/1PN1P3/3BQPPP/2R2RK1 b - - 0 14',
        setupMove: { from: 'd1', to: 'e2' },
        solution: ['h5e2', 'c3e2', 'b4d2'],
        look: {
          en: 'Knight c3 shields bishop d2 and queen e2 protects it. One trade can remove both.',
          vi: 'Mã c3 che cho Tượng d2, còn Hậu e2 giữ nó. Một lần đổi quân xóa được cả hai.',
        },
        why: {
          en: 'After Qxe2 the knight has to take back. The diagonal from b4 is open and nobody protects d2.',
          vi: 'Sau Qxe2, Mã buộc phải ăn lại. Đường chéo từ b4 mở ra và không còn ai giữ d2.',
        },
      },
      {
        id: 'undermining-5',
        rating: 1752,
        fen: '2kr2r1/p1pqb3/1pnp1nNp/8/Q2P4/8/PP4PP/RNB1R1K1 w - - 1 19',
        setupMove: { from: 'h8', to: 'g8' },
        solution: ['a4c6', 'd7c6', 'g6e7', 'c8d7', 'e7c6'],
        look: {
          en: 'Queen d7 protects bishop e7. Invite her to c6.',
          vi: 'Hậu d7 đang giữ Tượng e7. Mời nó sang c6.',
        },
        why: {
          en: 'Qxc6 Qxc6 gives the knight e7 with check, and from there it takes the queen back.',
          vi: 'Qxc6 Qxc6 nhường e7 cho Mã kèm chiếu, và từ đó Mã ăn lại Hậu.',
        },
      },
    ],
  },
  {
    id: 'clearance',
    section: 'advanced',
    title: 'Clearance',
    subtitle: 'Get out of the way!',
    concept:
      'Clearance moves or sacrifices one of your own pieces off a crucial square, rank, file, or diagonal so another piece can step in decisively.',
    lichessAngle: 'clearance',
    exercises: [
      {
        id: 'clearance-1',
        rating: 947,
        fen: 'r2q1rk1/5pp1/p1n1pn2/1p4p1/1P1PN3/P2Q2P1/5PP1/R3K2R w KQ - 0 17',
        setupMove: { from: 'h6', to: 'g5' },
        solution: ['e4f6', 'd8f6', 'd3h7'],
        look: {
          en: 'Queen d3 wants to go to h7. What stands on her diagonal, and who guards h7?',
          vi: 'Hậu d3 muốn vào h7. Quân nào chắn đường chéo, và ai giữ h7?',
        },
        why: {
          en: 'Your knight is in the way and knight f6 is the guard. Nxf6+ solves both, and Qh7 is mate.',
          vi: 'Mã của bạn chắn đường, còn Mã f6 giữ h7. Nxf6+ giải quyết cả hai, và Qh7 chiếu hết.',
        },
      },
      {
        id: 'clearance-2',
        rating: 1300,
        fen: '5k2/1Q3p1p/1p4p1/2p1rn2/8/5P2/PP3qPP/2R2R1K b - - 4 30',
        setupMove: { from: 'g1', to: 'f1' },
        solution: ['f5g3', 'h2g3', 'e5h5'],
        look: {
          en: 'Rook e5 would mate on h5. Two things are in the way.',
          vi: 'Xe e5 mà sang h5 là chiếu hết. Có hai thứ đang cản.',
        },
        why: {
          en: 'Ng3+ leaves the fifth rank and forces hxg3, which opens the h-file. Rh5 is mate.',
          vi: 'Ng3+ dọn hàng 5 và buộc hxg3, tức là mở cột h. Rh5 chiếu hết.',
        },
      },
      {
        id: 'clearance-3',
        rating: 1394,
        fen: '1k4r1/5p2/q3pb2/Pb2pn2/4Q3/6P1/3B1PK1/RR6 w - - 0 31',
        setupMove: { from: 'd7', to: 'b5' },
        solution: ['b1b5', 'a6b5', 'a1b1', 'b5b1', 'e4b1'],
        look: {
          en: 'Rook b1 stands where your other rook wants to be.',
          vi: 'Xe b1 đang đứng ở chỗ Xe kia của bạn muốn vào.',
        },
        why: {
          en: 'Rxb5+ clears b1 with a gain. Then Rb1 pins the queen to her king.',
          vi: 'Rxb5+ dọn ô b1 mà còn lời quân. Rồi Rb1 giằng Hậu với Vua.',
        },
      },
      {
        id: 'clearance-4',
        rating: 1743,
        fen: '2r2r2/4bp1k/3p4/p2R3N/1pq1p3/7B/PPP3RP/1K6 w - - 0 28',
        setupMove: { from: 'h8', to: 'h7' },
        solution: ['h5f6', 'e7f6', 'd5h5'],
        look: {
          en: 'Rook f5 would like to use h5, but your knight is there.',
          vi: 'Xe f5 muốn dùng ô h5, nhưng Mã của bạn đang đứng đó.',
        },
        why: {
          en: 'Nf6+ leaves with check, the bishop has to take, and Rh5 is mate.',
          vi: 'Nf6+ rời đi kèm chiếu, Tượng buộc phải ăn, và Rh5 chiếu hết.',
        },
      },
      {
        id: 'clearance-5',
        rating: 1894,
        fen: '2k4r/2p3q1/p2b3p/3R4/Pp3p2/5Q2/5PPP/4N1K1 w - - 4 31',
        setupMove: { from: 'b7', to: 'c8' },
        solution: ['d5d6', 'c7d6', 'f3a8', 'c8c7', 'a8a7', 'c7c6', 'a7g7'],
        look: {
          en: 'Queen f3 looks toward a8. Only your own rook blocks her.',
          vi: 'Hậu f3 nhìn về a8. Chỉ có Xe của chính bạn chắn đường.',
        },
        why: {
          en: 'Rxd6 clears the diagonal. Qa8+ and Qa7+ then skewer the king and queen g7.',
          vi: 'Rxd6 dọn đường chéo. Qa8+ rồi Qa7+ xiên Vua và Hậu g7.',
        },
      },
    ],
  },
];
