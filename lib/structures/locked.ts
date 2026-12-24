import type { PawnStructure } from './types';

export const LOCKED: PawnStructure[] = [
  {
    id: 'french-advance',
    section: 'locked',
    title: ['French, d4–e5 chain', 'Pháp, chuỗi d4–e5'],
    from: ['French Advance, Tarrasch; Caro-Kann Advance with ...c5', 'Pháp biến Tiến, Tarrasch; Caro-Kann biến Tiến với ...c5'],
    white: 'a2 b2 c3 d4 e5 f2 g2 h2',
    black: 'a7 b7 c5 d5 e6 f7 g7 h7',
    plans: {
      white: {
        arrows: ['g2g4', 'f1d3', 'h2h4'],
        keys: ['d4', 'e5'],
        points: [
          ['Space on the kingside: play there with g4, h4 or a piece attack.', 'Có không gian ở cánh Vua: chơi ở đó bằng g4, h4 hoặc dùng quân tấn công.'],
          ['Hold d4 as long as the attack needs it.', 'Giữ d4 chừng nào đòn tấn công còn cần.'],
          ['Chase the knight from f5: it is Black’s best attacker of d4.', 'Đuổi Mã khỏi f5: đó là quân đánh d4 tốt nhất của Đen.'],
        ],
      },
      black: {
        arrows: ['c5d4', 'g8f5', 'd8b6', 'f7f6'],
        keys: ['d4', 'f6'],
        points: [
          ['Hit the base of the chain: d4, with ...c5, ...Nc6, ...Qb6 and ...Nf5.', 'Đánh chân chuỗi Tốt: d4, bằng ...c5, ...Nc6, ...Qb6 và ...Nf5.'],
          ['Hit the head with ...f6 when development allows it.', 'Đánh đầu chuỗi bằng ...f6 khi đã ra đủ quân.'],
          ['Trade the bad bishop on c8, often with ...Bd7–b5.', 'Đổi Tượng c8 xấu, thường bằng ...Bd7–b5.'],
        ],
      },
    },
    trades: ['Black is happy to trade light-squared bishops. White keeps them for the attack.', 'Đen vui khi đổi được Tượng ô trắng. Trắng giữ lại để tấn công.'],
    mistake: ['White defends d4 with every piece and has none left for the kingside.', 'Trắng dồn mọi quân giữ d4 và không còn quân nào cho cánh Vua.'],
    model: [
      {
        game: 'bYwFa2SH',
        at: '9w',
        scene: ['Gukesh lets Black play on the queenside and goes for the king.', 'Gukesh để Đen chơi cánh Hậu và nhắm thẳng vào Vua.'],
        notes: [
          ['Develop and offer the d4-pawn.', 'Ra quân và mời ăn Tốt d4.', 'If Black grabs it, White’s pieces come out very fast.', 'Nếu Đen tham ăn, quân Trắng ra rất nhanh.'],
          ['Prepare g4: no checks on the g-file.', 'Chuẩn bị g4: Vua rời cột g.', 'The rook can use g1.', 'Xe có thể dùng ô g1.'],
          ['Protect b2 once and for all.', 'Giữ b2 một lần cho xong.', 'The queen on b6 will have nothing to eat.', 'Hậu ở b6 sẽ chẳng có gì để ăn.'],
          ['Chase the knight.', 'Đuổi Mã.', 'd4 loses its strongest attacker.', 'd4 bớt đi quân tấn công mạnh nhất.'],
          ['Support d4.', 'Đỡ d4.', 'White is fully developed.', 'Trắng đã ra gần hết quân.'],
          ['Go past the pawn.', 'Đi vượt qua Tốt.', 'The kingside is closed for Black and open for you.', 'Cánh Vua đóng với Đen và mở với bạn.'],
          ['Break the wall.', 'Phá tường.', 'Black cannot take well, and the king will never be safe on that side.', 'Đen khó mà ăn, và Vua Đen sẽ không bao giờ yên ở cánh đó.'],
        ],
      },
    ],
    practice: [
      {
        game: 'e09n1mAb',
        at: '13b',
        scene: ['Carlsen with Black. White is solid on d4, so open a second front.', 'Carlsen cầm Đen. Trắng giữ chắc d4, vậy hãy mở mặt trận thứ hai.'],
        notes: [
          ['Finish kingside development.', 'Ra nốt quân cánh Vua.', 'You are ready to castle.', 'Bạn sẵn sàng nhập thành.'],
          ['Gain space with tempo.', 'Chiếm không gian kèm nhịp.', 'Knight a4 has to go back.', 'Mã a4 phải lùi.'],
          ['King to safety.', 'Đưa Vua vào nơi an toàn.', 'Now all rooks play.', 'Giờ cả hai Xe tham chiến.'],
          ['Take the defender of d4.', 'Ăn quân đang giữ d4.', 'White’s dark squares are weak now.', 'Các ô đen của Trắng giờ yếu.'],
          ['Open the queenside.', 'Mở cánh Hậu.', 'Your rook is already on c8.', 'Xe của bạn đã ở sẵn c8.'],
          ['Take back and hit the bishop.', 'Ăn lại và đánh Tượng.', 'The knight looks at d3, and the c-file is yours.', 'Mã nhìn vào d3, và cột c là của bạn.'],
        ],
      },
    ],
    takeaway: ['Black attacks d4, then e5. White must turn the extra space into an attack before that works.', 'Đen đánh d4, rồi tới e5. Trắng phải biến không gian thành đòn tấn công trước khi điều đó xảy ra.'],
  },
  {
    id: 'french-e5-f4',
    section: 'locked',
    title: ['French with e5 and f4', 'Pháp với e5 và f4'],
    from: ['French Steinitz, Boleslavsky; similar to the Pirc Austrian', 'Pháp biến Steinitz, Boleslavsky'],
    white: 'a2 b2 c2 e5 f4 g2 h2',
    black: 'a7 b7 d5 e6 f7 g7 h7',
    plans: {
      white: {
        arrows: ['f4f5', 'c3e2', 'e2d4', 'f1d3'],
        keys: ['d4', 'f5'],
        points: [
          ['f5 is the break. Behind it stand rook f1, queen f2 and bishop d3.', 'f5 là nước đột phá. Phía sau là Xe f1, Hậu f2 và Tượng d3.'],
          ['Trade on c5 and use d4 for a knight.', 'Đổi ở c5 rồi dùng ô d4 cho Mã.'],
          ['Bishop d3 looks at h7; keep queens on.', 'Tượng d3 nhìn vào h7; giữ Hậu lại.'],
        ],
      },
      black: {
        arrows: ['b7b5', 'b5b4', 'f7f6', 'c8a6'],
        keys: ['f6', 'c4'],
        points: [
          ['Run with ...a6, ...b5–b4 against knight c3.', 'Chạy ...a6, ...b5–b4 để đuổi Mã c3.'],
          ['Break the head of the chain with ...f6.', 'Phá đầu chuỗi Tốt bằng ...f6.'],
          ['Trade the bishop c8 with ...a5 and ...Ba6.', 'Đổi Tượng c8 bằng ...a5 và ...Ba6.'],
        ],
      },
    },
    trades: ['Black wants to trade the light-squared bishops. Then f5 loses much of its force.', 'Đen muốn đổi Tượng ô trắng. Khi đó f5 mất nhiều sức mạnh.'],
    mistake: ['Black castles into it without ...f6 or counterplay ready.', 'Đen nhập thành vào đúng chỗ bị tấn công mà chưa có ...f6 hay phản công.'],
    model: [
      {
        game: 'TvFtivXI',
        at: '10w',
        scene: ['White has cleared the centre and prepares f5.', 'Trắng đã dọn trung tâm và chuẩn bị f5.'],
        notes: [
          ['Trade the dark-squared bishops.', 'Đổi Tượng ô đen.', 'Black’s dark squares, above all d4 and d6, are weaker now.', 'Các ô đen của Đen, nhất là d4 và d6, yếu đi.'],
          ['Aim at h7.', 'Nhắm vào h7.', 'If Black castles short, the attack is ready.', 'Nếu Đen nhập thành ngắn, đòn tấn công đã sẵn.'],
          ['Cover the diagonal to your king.', 'Giữ đường chéo dẫn tới Vua mình.', 'The queen also stands behind the f-pawn.', 'Hậu cũng đứng sau Tốt f.'],
          ['Turn towards d4 and f4.', 'Rẽ về phía d4 và f4.', 'The knight was attacked anyway and gets better.', 'Đằng nào Mã cũng bị đuổi, giờ nó còn đứng tốt hơn.'],
          ['Castle, with the rook on the right file.', 'Nhập thành, Xe vào đúng cột.', 'Rook f1 supports the break.', 'Xe f1 hỗ trợ nước đột phá.'],
          ['Break.', 'Đột phá.', 'A pawn for open lines and the square f4.', 'Một Tốt đổi lấy đường mở và ô f4.'],
          ['Use the square.', 'Dùng ngay ô đó.', 'The knight hits d5 and eyes e6.', 'Mã đánh d5 và nhòm e6.'],
          ['Open the king.', 'Mở toang Vua Đen.', 'A second pawn against the king in the centre.', 'Thí tiếp Tốt để đánh Vua còn ở giữa.'],
        ],
      },
    ],
    practice: [
      {
        game: '0ES0ezN4',
        at: '14b',
        scene: ['Carlsen with Black. Simplify in the centre, then hit the chain.', 'Carlsen cầm Đen. Đơn giản hóa trung tâm rồi đánh chuỗi Tốt.'],
        notes: [
          ['Open the c-file.', 'Mở cột c.', 'Rook c8 and queen c7 are already waiting.', 'Xe c8 và Hậu c7 đã chờ sẵn.'],
          ['Trade a pair of knights.', 'Đổi một cặp Mã.', 'White’s attack has one piece less.', 'Đòn tấn công của Trắng bớt một quân.'],
          ['Challenge the strong bishop.', 'Thách đấu con Tượng mạnh.', 'Bishop d4 was holding White’s position together.', 'Tượng d4 đang giữ cả thế trận Trắng.'],
          ['Trade it.', 'Đổi nó.', 'e5 has lost its best support.', 'e5 mất chỗ dựa tốt nhất.'],
          ['Hit the head of the chain.', 'Đánh vào đầu chuỗi Tốt.', 'e5 falls or opens the f-file for your rook.', 'e5 sẽ mất hoặc mở cột f cho Xe bạn.'],
        ],
      },
    ],
    takeaway: ['White plays f5, Black plays ...b4 and ...f6. The bishop on c8 tells you who is doing better.', 'Trắng chơi f5, Đen chơi ...b4 và ...f6. Nhìn Tượng c8 là biết bên nào đang tốt hơn.'],
  },
  {
    id: 'closed-ruy',
    section: 'locked',
    title: ['Closed Spanish', 'Tây Ban Nha đóng'],
    from: ['Ruy Lopez, Chigorin, Breyer and others with d5', 'Ruy Lopez, Chigorin, Breyer và các biến có d5'],
    white: 'a2 b2 c3 d5 e4 f2 g2 h3',
    black: 'a6 b5 c5 d6 e5 f7 g7 h7',
    plans: {
      white: {
        arrows: ['a2a4', 'b1d2', 'd2f1', 'f1g3'],
        keys: ['f5', 'b5'],
        points: [
          ['a4 attacks b5 and opens the a-file.', 'a4 đánh b5 và mở cột a.'],
          ['The Spanish knight walks Nd2–f1–g3 or e3 towards f5.', 'Mã kiểu Tây Ban Nha đi Nd2–f1–g3 hoặc e3 để tới f5.'],
          ['b3 or b4 stops ...c4 and shuts out knight a5.', 'b3 hoặc b4 ngăn ...c4 và nhốt Mã a5.'],
        ],
      },
      black: {
        arrows: ['c5c4', 'a5b7', 'b7c5', 'f7f5'],
        keys: ['c5', 'd3'],
        points: [
          ['...c4 makes c5 a square for the knight from a5 by way of b7.', '...c4 tạo ô c5 cho Mã a5 đi vòng qua b7.'],
          ['The break ...f5 needs ...g6 and ...Ne8–g7.', 'Đột phá ...f5 cần ...g6 và ...Ne8–g7.'],
          ['Taking on d4 before d5 opens the c-file instead.', 'Hoặc ăn d4 trước khi Trắng đi d5 để mở cột c.'],
        ],
      },
    },
    trades: ['White has more space and avoids trades until the a-file is open.', 'Trắng có nhiều không gian và tránh đổi quân cho tới khi cột a mở.'],
    mistake: ['Black leaves the knight on a5 with no way out.', 'Đen để Mã ở a5 mà không có đường ra.'],
    model: [
      {
        game: 'F1O04Umm',
        at: '11w',
        scene: ['White builds the centre and then closes it.', 'Trắng dựng trung tâm rồi đóng nó lại.'],
        notes: [
          ['Build the centre.', 'Dựng trung tâm.', 'c3 was played for this.', 'Nước c3 trước đó là để dành cho việc này.'],
          ['Close it and take space.', 'Đóng lại và chiếm không gian.', 'Knight a5 is suddenly far from the game.', 'Mã a5 bỗng ở rất xa cuộc chơi.'],
          ['Take c4 from the knight.', 'Lấy mất ô c4 của Mã.', 'It has no square left but b7.', 'Nó chỉ còn mỗi ô b7.'],
          ['Look at d6.', 'Nhìn vào d6.', 'The bishop is active in front of its pawns.', 'Tượng hoạt động ở phía trước hàng Tốt.'],
        ],
      },
      {
        game: 'F1O04Umm',
        at: '32w',
        scene: ['Twenty moves later White opens the second front.', 'Hai mươi nước sau, Trắng mở mặt trận thứ hai.'],
        notes: [
          ['Ask the bishop to leave.', 'Mời Tượng đi chỗ khác.', 'd4 is no longer Black’s outpost.', 'Ô d4 không còn là tiền đồn của Đen.'],
          ['Attack b5.', 'Đánh vào b5.', 'Black has to look for play on the kingside.', 'Đen phải tìm cơ hội ở cánh Vua.'],
          ['Open the b1–h7 diagonal.', 'Mở đường chéo b1–h7.', 'Bishop d3 wakes up.', 'Tượng d3 thức dậy.'],
          ['Hit the centre from the other side.', 'Đánh trung tâm từ phía bên kia.', 'Black’s king has little pawn cover left.', 'Vua Đen gần như không còn Tốt che chắn.'],
        ],
      },
    ],
    practice: [
      {
        game: 'NRszbm6D',
        at: '11b',
        scene: ['Black’s side. Do not wait for d5: use the c-file.', 'Bên Đen. Đừng chờ Trắng đi d5: hãy dùng cột c.'],
        notes: [
          ['Protect e5 and look down the c-file.', 'Giữ e5 và nhìn dọc cột c.', 'Bishop c2 is on the same file.', 'Tượng c2 nằm cùng cột.'],
          ['Open it.', 'Mở nó ra.', 'White must take back with the pawn.', 'Trắng phải ăn lại bằng Tốt.'],
          ['Bring the knight back from the edge.', 'Đưa Mã từ biên trở về.', 'It attacks d4 and eyes b4.', 'Nó đánh d4 và nhòm b4.'],
          ['Gain space and chase knight b3.', 'Chiếm không gian và dọa Mã b3.', '...a4 is the threat.', 'Dọa đi ...a4.'],
          ['Do it.', 'Đi luôn.', 'The knight has to go back.', 'Mã phải lùi.'],
          ['Attack the bishop.', 'Tấn công Tượng.', 'White’s best attacker has to hide on b1 and locks in rook a1.', 'Quân tấn công tốt nhất của Trắng phải trốn vào b1 và nhốt luôn Xe a1.'],
        ],
      },
    ],
    takeaway: ['After d5: White a4 and the knight to f5; Black ...c4 and ...Nc5, or ...f5.', 'Sau d5: Trắng chơi a4 và đưa Mã tới f5; Đen chơi ...c4 và ...Nc5, hoặc ...f5.'],
  },
  {
    id: 'doubled-c-pawns',
    section: 'locked',
    title: ['Doubled c-pawns', 'Tốt chồng cột c'],
    from: ['Nimzo-Indian, Hübner and Sämisch; some English lines', 'Nimzo-Ấn, biến Hübner và Sämisch; một số biến Anh'],
    white: 'a2 c3 c4 d5 e4 f2 g2 h2',
    black: 'a7 b7 c5 d6 e5 f7 g7 h7',
    plans: {
      white: {
        arrows: ['f2f4', 'd2f1', 'f1e3', 'h2h4'],
        keys: ['f5', 'f4'],
        points: [
          ['You have two bishops: open the kingside with f4.', 'Bạn có cặp Tượng: mở cánh Vua bằng f4.'],
          ['Knight f1–e3 towards f5.', 'Mã f1–e3 để tới f5.'],
          ['Protect c4 once and then forget about it.', 'Giữ c4 một lần rồi đừng bận tâm nữa.'],
        ],
      },
      black: {
        arrows: ['b7b6', 'c8a6', 'c6a5', 'a5c4'],
        keys: ['c4', 'e5'],
        points: [
          ['Close the centre with ...d6 and ...e5: bishops need open lines.', 'Đóng trung tâm bằng ...d6 và ...e5: Tượng cần đường mở.'],
          ['Attack c4 with ...b6, ...Ba6 and ...Na5.', 'Đánh c4 bằng ...b6, ...Ba6 và ...Na5.'],
          ['Block f4 or answer it with ...exf4 and a knight on e5.', 'Chặn f4, hoặc đáp ...exf4 rồi đưa Mã vào e5.'],
        ],
      },
    },
    trades: ['Black wants closed positions and endings. White wants open lines for the bishops.', 'Đen muốn thế đóng và tàn cuộc. Trắng muốn đường mở cho cặp Tượng.'],
    mistake: ['White opens the queenside where the weak pawns are.', 'Trắng mở cánh Hậu, đúng nơi có Tốt yếu.'],
    model: [
      {
        game: 'vYkjHnUY',
        at: '6b',
        scene: ['Ivanchuk doubles the pawns and then closes every door for the bishops.', 'Ivanchuk làm chồng Tốt, rồi đóng mọi cánh cửa của cặp Tượng.'],
        notes: [
          ['Give the bishop for the structure.', 'Đổi Tượng lấy cấu trúc.', 'White’s c-pawns are doubled for the rest of the game.', 'Tốt c của Trắng bị chồng đến hết ván.'],
          ['Start building on dark squares.', 'Bắt đầu dựng thành trên ô đen.', 'The bishop that left was dark-squared, so the pawns take over its job.', 'Tượng vừa đổi là Tượng ô đen, nên Tốt nhận việc của nó.'],
          ['Close the centre.', 'Đóng trung tâm.', 'The bishop on c1 has no diagonal.', 'Tượng c1 không có đường chéo nào.'],
          ['Castle.', 'Nhập thành.', 'There is no hurry in a closed position.', 'Thế đóng thì không cần vội.'],
          ['Protect c5 and open a road to a6.', 'Giữ c5 và mở đường tới a6.', 'c4 is the target of the whole game.', 'c4 là mục tiêu của cả ván cờ.'],
          ['Bring the knight to the kingside.', 'Đưa Mã sang cánh Vua.', 'White has closed the centre, so this knight watches f5 and g6.', 'Trắng đã đóng trung tâm, nên Mã này canh f5 và g6.'],
        ],
      },
    ],
    practice: [
      {
        game: 'HbghAOAb',
        at: '8w',
        scene: ['Now White’s side: take space and send the knight round.', 'Giờ bên Trắng: chiếm không gian và đưa Mã đi vòng.'],
        notes: [
          ['Take the centre.', 'Chiếm trung tâm.', 'Bishop d3 is behind it for now, but f4 will come.', 'Tượng d3 tạm đứng sau, nhưng f4 sẽ tới.'],
          ['Close and gain space.', 'Đóng lại và chiếm không gian.', 'Knight c6 loses its square.', 'Mã c6 mất chỗ đứng.'],
          ['Free the f-pawn.', 'Giải phóng Tốt f.', 'The knight starts its tour as well.', 'Mã cũng bắt đầu hành trình.'],
          ['Go towards e3 or g3.', 'Hướng tới e3 hoặc g3.', 'From there it reaches f5.', 'Từ đó nó tới được f5.'],
          ['Protect c3 with the least useful piece.', 'Giữ c3 bằng quân ít việc nhất.', 'The queen’s attack on a5 is over.', 'Hậu a5 không còn gì để đánh.'],
          ['Take space on the kingside.', 'Chiếm không gian cánh Vua.', 'You play where the pawns are healthy.', 'Bạn chơi ở nơi Tốt mình khỏe.'],
        ],
      },
    ],
    takeaway: ['A weakness only counts if it can be attacked. Black closes and hits c4; White opens the other side.', 'Điểm yếu chỉ đáng kể khi bị đánh tới. Đen đóng thế và đánh c4; Trắng mở cánh kia.'],
  },
  {
    id: 'berlin',
    section: 'locked',
    title: ['Berlin endgame', 'Tàn cuộc Berlin'],
    from: ['Ruy Lopez, Berlin Defence; the Exchange Spanish is a cousin', 'Ruy Lopez, phòng thủ Berlin; họ hàng với Tây Ban Nha Đổi quân'],
    white: 'a2 b2 c2 e5 f2 g2 h3',
    black: 'a7 b7 c6 c7 f7 g7 h6',
    plans: {
      white: {
        arrows: ['g2g4', 'f2f4', 'e5e6'],
        keys: ['e6', 'f5'],
        points: [
          ['Four pawns against three on the kingside: g4, f4, f5.', 'Bốn Tốt đấu ba ở cánh Vua: g4, f4, f5.'],
          ['The king marches with them to g3 and f4.', 'Vua đi cùng Tốt, qua g3 và f4.'],
          ['Every trade of pieces helps, because the pawn ending is winning.', 'Đổi quân đều có lợi, vì vào tàn cuộc Tốt là thắng.'],
        ],
      },
      black: {
        arrows: ['h6h5', 'c6c5', 'c8e6', 'd8e8'],
        keys: ['f5', 'e6'],
        points: [
          ['Block on the light squares: bishop and knight hold f5 and e6.', 'Chặn trên ô trắng: Tượng và Mã giữ f5 và e6.'],
          ['Stop g4 with ...h5.', 'Ngăn g4 bằng ...h5.'],
          ['Keep the bishop pair: it is your compensation for the pawns.', 'Giữ cặp Tượng: đó là thứ bù cho hàng Tốt.'],
        ],
      },
    },
    trades: ['White trades everything. Black avoids it, above all losing the bishop pair.', 'Trắng đổi được gì thì đổi. Đen thì tránh, nhất là mất cặp Tượng.'],
    mistake: ['Black allows g4 and f4–f5 without a blockade.', 'Đen để Trắng đi g4 và f4–f5 mà không phong tỏa.'],
    model: [
      {
        game: '0gMBjsOj',
        at: '17w',
        scene: ['World Championship 2014. Carlsen brings the king, then the pawns.', 'Giải Vô địch Thế giới 2014. Carlsen đưa Vua lên trước, Tốt theo sau.'],
        notes: [
          ['Start the king’s march.', 'Vua bắt đầu hành quân.', 'In this ending the king is an attacking piece.', 'Trong tàn cuộc này, Vua là quân tấn công.'],
          ['Stop the queenside once.', 'Khóa cánh Hậu một lần.', '...a4 is not coming any more.', 'Đen không còn đi được ...a4.'],
          ['Take f5 from Black.', 'Lấy mất ô f5 của Đen.', 'The majority has started to move.', 'Đa số Tốt bắt đầu tiến.'],
          ['Support f4.', 'Đỡ nước f4.', 'The king protects the pawns himself.', 'Vua tự mình bảo vệ hàng Tốt.'],
          ['Free the f-pawn.', 'Giải phóng Tốt f.', 'The knight is going to e4.', 'Mã sẽ tới e4.'],
          ['Centralise.', 'Đưa Mã ra trung tâm.', 'f6 is a hole in Black’s camp.', 'f6 là lỗ hổng trong trận địa Đen.'],
          ['Drop into it.', 'Cắm vào đó.', 'Rooks and bishop f8 have nowhere to go.', 'Xe và Tượng f8 của Đen hết đường.'],
        ],
      },
      {
        game: '0gMBjsOj',
        at: '30w',
        scene: ['Black has given an exchange for a pawn wall. Open it.', 'Đen đã đổi Xe lấy quân nhẹ để dựng tường Tốt. Hãy phá tường.'],
        notes: [
          ['Break.', 'Đột phá.', 'The f-file and f4 open for your pieces.', 'Cột f và ô f4 mở cho quân bạn.'],
          ['Take back with a knight.', 'Ăn lại bằng Mã.', 'It attacks both e6 and g6.', 'Nó đánh cả e6 lẫn g6.'],
          ['Take again.', 'Ăn tiếp.', 'Bishop e6 has lost a protector.', 'Tượng e6 mất chỗ dựa.'],
          ['Invade.', 'Xâm nhập.', 'c7 and f7 are attacked. The structure has won the game.', 'c7 và f7 cùng bị đánh. Cấu trúc Tốt đã quyết định ván cờ.'],
        ],
      },
    ],
    practice: [
      {
        game: 'BYevzpdi',
        at: '9b',
        scene: ['One year later Carlsen defends it with Black. Stop g4.', 'Sau đó Carlsen lại cầm Đen phòng thủ thế này. Hãy ngăn g4.'],
        notes: [
          ['Make g4 cost something.', 'Khiến g4 phải trả giá.', 'g4 now opens the h-file for your rook.', 'Giờ g4 sẽ mở cột h cho Xe bạn.'],
          ['Develop and cover g5.', 'Ra quân và giữ ô g5.', 'No white piece can settle there.', 'Không quân Trắng nào đứng được ở đó.'],
          ['Step aside with the king.', 'Đưa Vua tránh sang bên.', 'From e8 it guards f7 and can stay there.', 'Từ e8 nó giữ f7 và có thể ở lại đó.'],
          ['Trade a pair of knights.', 'Đổi một cặp Mã.', 'You keep both bishops.', 'Bạn vẫn giữ cặp Tượng.'],
          ['Take back.', 'Ăn lại.', 'The bishop is active on h4.', 'Tượng ở h4 hoạt động tốt.'],
          ['Take the blockading square.', 'Chiếm ô phong tỏa.', 'Light-squared bishop on f5: White’s majority stands still.', 'Tượng ô trắng ở f5: đa số Tốt của Trắng đứng im.'],
        ],
      },
    ],
    takeaway: ['White: king and majority forward, trade pieces. Black: light-square blockade and the bishop pair.', 'Trắng: Vua và đa số Tốt tiến lên, đổi quân. Đen: phong tỏa ô trắng và giữ cặp Tượng.'],
  },
];
