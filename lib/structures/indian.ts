import type { PawnStructure } from './types';

export const INDIAN: PawnStructure[] = [
  {
    id: 'asymmetric-benoni',
    section: 'indian',
    title: ['Modern Benoni', 'Benoni hiện đại'],
    from: ['Modern Benoni, some King’s Indian and Fianchetto lines', 'Benoni hiện đại, một số biến Ấn Độ Vua'],
    white: 'a2 b2 d5 e4 f2 g2 h2',
    black: 'a7 b7 c5 d6 f7 g6 h7',
    plans: {
      white: {
        arrows: ['e4e5', 'f3d2', 'd2c4', 'f2f4'],
        keys: ['c4', 'e5'],
        points: [
          ['Knight to c4: it hits d6 and supports e5.', 'Mã tới c4: đánh d6 và hỗ trợ e5.'],
          ['The break e5 uses the extra centre pawn.', 'Đột phá e5 để dùng Tốt trung tâm dư.'],
          ['Stop ...b5 with a4.', 'Ngăn ...b5 bằng a4.'],
        ],
      },
      black: {
        arrows: ['b7b5', 'f8e8', 'g7d4'],
        keys: ['b5', 'e4', 'e5'],
        points: [
          ['Push the queenside majority: ...a6 and ...b5.', 'Đẩy đa số Tốt cánh Hậu: ...a6 và ...b5.'],
          ['Rook to e8 against e4.', 'Xe về e8 để ép e4.'],
          ['Trade the light-squared bishop for a knight with ...Bg4.', 'Đổi Tượng ô trắng lấy Mã bằng ...Bg4.'],
        ],
      },
    },
    trades: ['Black is cramped and likes one or two trades. White keeps knights for c4 and e4.', 'Đen chật nên thích đổi một hai cặp quân. Trắng giữ Mã cho c4 và e4.'],
    mistake: ['Black plays quietly. Without ...b5 or pressure on e4, e5 will come and win.', 'Đen chơi cầm chừng. Không có ...b5 hay sức ép ở e4 thì e5 sẽ tới và thắng.'],
    model: [
      {
        game: '4iJY2amG',
        at: '8b',
        scene: ['Black creates the structure and plays for speed.', 'Đen tạo ra cấu trúc này và chơi thật nhanh.'],
        notes: [
          ['Open the e-file.', 'Mở cột e.', 'Now you have the queenside majority, White the centre.', 'Giờ bạn có đa số Tốt cánh Hậu, Trắng có trung tâm.'],
          ['Attack the knight that wants to go to c4.', 'Tấn công con Mã muốn tới c4.', 'This bishop has little to do otherwise.', 'Nếu không, Tượng này chẳng có việc gì làm.'],
          ['Trade it.', 'Đổi nó.', 'Black gets some air.', 'Đen dễ thở hơn.'],
          ['Attack e4.', 'Đánh vào e4.', 'Rook and knight hit the pawn, and queen e2 is on the same file.', 'Xe và Mã cùng đánh Tốt, mà Hậu e2 lại ở cùng cột.'],
          ['Sacrifice the pawn to use that.', 'Thí Tốt để khai thác điều đó.', 'The knight that guarded e4 is invited away.', 'Con Mã đang giữ e4 bị kéo đi chỗ khác.'],
          ['Take in the centre.', 'Ăn ở trung tâm.', 'White’s queen stands opposite your rook, so she has to move.', 'Hậu Trắng đối mặt với Xe bạn nên phải chạy.'],
          ['Chase the knight.', 'Đuổi Mã.', 'You gain the tempo that you need.', 'Bạn lời đúng cái nhịp đang cần.'],
          ['Damage the pawns.', 'Phá hàng Tốt.', 'Material is level, and bishop g7 has the long diagonal.', 'Quân số ngang nhau, và Tượng g7 làm chủ đường chéo dài.'],
        ],
      },
    ],
    practice: [
      {
        game: 'JTywutIO',
        at: '10w',
        scene: ['Play White against it. Slow Black down and head for c4.', 'Cầm Trắng chống lại. Hãm Đen lại và hướng tới c4.'],
        notes: [
          ['Stop the queenside push.', 'Chặn nước đẩy ở cánh Hậu.', '...b5 is no longer easy.', 'Đen khó đi ...b5 hơn.'],
          ['Look at the weak pawn.', 'Nhìn vào Tốt yếu.', 'Bishop f4 ties a piece to d6.', 'Tượng f4 buộc một quân Đen phải giữ d6.'],
          ['Avoid the bad trade and go to the good square.', 'Tránh lần đổi bất lợi và tới ô tốt.', 'The knight goes to c4, where it belongs.', 'Mã sẽ tới c4, đúng chỗ của nó.'],
          ['Take back and support e4 and e5.', 'Ăn lại, đỡ e4 và e5.', 'White is developed and has more space.', 'Trắng đã ra quân xong và có nhiều không gian hơn.'],
          ['Keep the bishop, aim at c5.', 'Giữ Tượng, nhắm vào c5.', 'Knight h5 stands on the edge, and your centre is ready.', 'Mã h5 đứng ngoài biên, còn trung tâm của bạn đã sẵn sàng.'],
        ],
      },
    ],
    takeaway: ['White: Nc4 and e5. Black: ...b5 and pressure on e4. Speed matters more than material.', 'Trắng: Nc4 và e5. Đen: ...b5 và sức ép ở e4. Tốc độ quan trọng hơn quân số.'],
  },
  {
    id: 'symmetric-benoni',
    section: 'indian',
    title: ['Czech Benoni', 'Benoni đóng (Czech Benoni)'],
    from: ['Czech Benoni, some closed King’s Indians and Petrosian lines', 'Czech Benoni, một số biến Ấn Độ Vua đóng'],
    white: 'a2 b2 c4 d5 e4 f2 g2 h2',
    black: 'a7 b7 c5 d6 e5 f7 g7 h7',
    plans: {
      white: {
        arrows: ['b2b4', 'f2f4', 'g2g4'],
        keys: ['b4', 'f4'],
        points: [
          ['More space on both sides: choose where to open, b4 or f4.', 'Nhiều không gian ở cả hai cánh: chọn nơi để mở, b4 hoặc f4.'],
          ['Take your time and stop Black’s breaks first.', 'Cứ từ từ, chặn các nước đột phá của Đen trước.'],
          ['The light-squared bishop belongs on d3 or h3.', 'Tượng ô trắng nên ở d3 hoặc h3.'],
        ],
      },
      black: {
        arrows: ['f7f5', 'b7b5', 'e7g5', 'f6h5'],
        keys: ['f4', 'b5'],
        points: [
          ['Trade the bad dark-squared bishop with ...Bg5.', 'Đổi Tượng ô đen xấu bằng ...Bg5.'],
          ['Bring knights to g6 and h5, and to f4.', 'Đưa Mã tới g6, h5 rồi vào f4.'],
          ['Breaks are ...f5 and, with preparation, ...b5.', 'Đột phá bằng ...f5, hoặc ...b5 khi đã chuẩn bị.'],
        ],
      },
    },
    trades: ['Black’s bishop is bad, White’s space is large: trades of minor pieces help Black.', 'Tượng Đen xấu, không gian Trắng rộng: đổi quân nhẹ có lợi cho Đen.'],
    mistake: ['Black plays ...b5 as a gambit without pressure. White takes and simply keeps it.', 'Đen thí ...b5 mà không có sức ép. Trắng ăn và giữ luôn.'],
    model: [
      {
        game: 'fdpzbDmu',
        at: '9w',
        scene: ['Black wants a Benko in a closed centre. Show why it is not the same.', 'Đen muốn chơi kiểu Benko khi trung tâm đóng. Hãy cho thấy vì sao không giống.'],
        notes: [
          ['Castle before anything opens.', 'Nhập thành trước khi thế cờ mở.', 'Black breaks now, and you are ready.', 'Đen đột phá, còn bạn đã sẵn sàng.'],
          ['Take.', 'Ăn.', 'Bishop e7 is not on the long diagonal, so there is little pressure.', 'Tượng Đen ở e7 chứ không ở đường chéo dài, nên sức ép rất ít.'],
          ['Take again.', 'Ăn tiếp.', 'The other knight is ready to support it.', 'Mã kia sẵn sàng đỡ nó.'],
          ['Back it up with the other knight.', 'Dùng Mã kia đỡ.', 'b5 is now yours for good.', 'Ô b5 giờ thuộc về bạn.'],
          ['Add the pawn.', 'Thêm Tốt vào.', 'The a-pawn is passed, and the knights cannot be moved.', 'Tốt a là Tốt thông, và hai Mã đứng vững.'],
          ['Free f1 for the bishop.', 'Nhường ô f1 cho Tượng.', 'It will join the fight for b5.', 'Nó sẽ tham gia giữ b5.'],
          ['Bring the third guard.', 'Đưa quân thứ ba vào giữ.', 'Black runs out of attackers on b5.', 'Đen hết quân để đánh b5.'],
          ['Take back.', 'Ăn lại.', 'A pawn up with a monster on b5.', 'Hơn một Tốt, lại có con Mã khổng lồ ở b5.'],
        ],
      },
    ],
    practice: [
      {
        game: '3SkMteef',
        at: '8b',
        scene: ['Play Black the patient way: improve the knights.', 'Cầm Đen và chơi kiên nhẫn: cải thiện hai Mã.'],
        notes: [
          ['Fix White’s kingside.', 'Khóa cánh Vua của Trắng.', 'g3 will always cost White something now.', 'Từ giờ Trắng đi g3 sẽ luôn phải trả giá.'],
          ['Start the trip to g6.', 'Bắt đầu hành trình tới g6.', 'On d7 the knight only blocked its own pieces.', 'Ở d7, Mã chỉ cản quân mình.'],
          ['Arrive.', 'Đến nơi.', 'f4 is close.', 'Ô f4 đã gần.'],
        ],
      },
      {
        game: '3SkMteef',
        at: '14b',
        scene: ['The queenside is quiet. Take aim at f4.', 'Cánh Hậu đang yên. Hãy nhắm vào f4.'],
        notes: [
          ['Bring the second knight.', 'Đưa Mã thứ hai tới.', 'Both knights look at f4.', 'Cả hai Mã cùng nhìn f4.'],
          ['Put the king where it is safe and frees the rook.', 'Đưa Vua về chỗ an toàn, không cản Xe.', 'The rook can use h6 later.', 'Sau này Xe có thể dùng ô h6.'],
          ['Improve the worst piece.', 'Cải thiện quân tệ nhất.', 'The bishop leaves e7 and can go to g5.', 'Tượng rời e7 và có thể sang g5.'],
        ],
      },
    ],
    takeaway: ['Everything is locked, so pieces and patience decide. Know your one good break before you play it.', 'Mọi thứ bị khóa nên quân và sự kiên nhẫn quyết định. Hãy biết rõ nước đột phá tốt của mình trước khi đi.'],
  },
  {
    id: 'benko',
    section: 'indian',
    title: ['Benko structure', 'Cấu trúc Benko'],
    from: ['Benko Gambit, similar ideas in the Modern Benoni', 'Gambit Benko, ý tưởng tương tự trong Benoni hiện đại'],
    white: 'a2 b2 d5 e4 f2 g2 h2',
    black: 'c5 d6 e7 f7 g6 h7',
    plans: {
      white: {
        arrows: ['e4e5', 'a2a4', 'b2b3'],
        keys: ['b5', 'e5'],
        points: [
          ['Finish development and make the king safe first.', 'Ra hết quân và đưa Vua vào chỗ an toàn trước.'],
          ['Use b5 for a knight and hold a4 and b3.', 'Dùng ô b5 cho Mã, giữ a4 và b3.'],
          ['Break with e5 to turn the extra pawn into something.', 'Đột phá e5 để biến Tốt hơn thành lợi thế thật.'],
        ],
      },
      black: {
        arrows: ['a8a2', 'f8b8', 'g7b2', 'c5c4'],
        keys: ['a2', 'b2', 'c4'],
        points: [
          ['Rooks to a8 and b8, bishop on g7: three pieces press a2 and b2.', 'Xe ở a8 và b8, Tượng ở g7: ba quân cùng ép a2 và b2.'],
          ['Trade light-squared bishops so that White cannot castle.', 'Đổi Tượng ô trắng để Trắng không nhập thành được.'],
          ['Knights go to c4 or d3 by way of b6 or e5.', 'Mã tới c4 hoặc d3 qua b6 hay e5.'],
        ],
      },
    },
    trades: ['Unusual: even the ending is good for Black, because the pressure stays.', 'Điều đặc biệt: vào tàn cuộc Đen vẫn ổn, vì sức ép không mất.'],
    mistake: ['White returns to defend passively. A pawn up with no moves is not better.', 'Trắng lùi về thủ bị động. Hơn Tốt mà không có nước đi thì không phải là hơn.'],
    model: [
      {
        game: 'OAqIpO80',
        at: '4b',
        scene: ['White has taken on b5. Give the second pawn and open two files.', 'Trắng vừa ăn b5. Hãy cho nốt Tốt thứ hai và mở hai cột.'],
        notes: [
          ['Offer it.', 'Mời ăn.', 'The a- and b-files open for your rooks.', 'Cột a và b mở cho Xe bạn.'],
          ['No hurry to take back.', 'Không cần ăn lại ngay.', 'The bishop goes to its best diagonal first.', 'Đưa Tượng tới đường chéo tốt nhất trước.'],
          ['Take now and stop castling.', 'Giờ mới ăn, và cản nhập thành.', 'The bishop looks at f1.', 'Tượng nhìn vào f1.'],
          ['Trade.', 'Đổi.', 'The white king has to take and loses the right to castle.', 'Vua Trắng phải ăn lại và mất quyền nhập thành.'],
          ['Hold the centre.', 'Giữ trung tâm.', 'e5 is covered, and the knight gets d7.', 'Ô e5 được giữ, và Mã có ô d7.'],
          ['Point the bishop at b2.', 'Cho Tượng chỉ vào b2.', 'Knight c3 and pawn b2 are on one line.', 'Mã c3 và Tốt b2 nằm trên một đường.'],
          ['Develop towards b6 or e5.', 'Ra Mã, hướng tới b6 hoặc e5.', 'The queen gets free squares behind it.', 'Hậu có thêm ô trống phía sau.'],
          ['Castle: everything is in place.', 'Nhập thành: mọi thứ vào vị trí.', 'A pawn down with easy moves for the next twenty moves.', 'Kém một Tốt nhưng hai mươi nước tới đều dễ đi.'],
        ],
      },
    ],
    practice: [
      {
        game: 'OAqIpO80',
        at: '9w',
        scene: ['Same game, White’s side. You lost the right to castle: get the king safe anyway.', 'Vẫn ván đó, bên Trắng. Bạn mất quyền nhập thành: vẫn phải đưa Vua vào chỗ an toàn.'],
        notes: [
          ['Make a house for the king.', 'Làm nhà cho Vua.', 'Castling by hand takes two moves.', 'Nhập thành bằng tay chỉ mất hai nước.'],
          ['Move in.', 'Dọn vào.', 'The rook on h1 is free to come out.', 'Xe h1 có đường ra.'],
          ['Take space and prepare the break.', 'Chiếm không gian và chuẩn bị đột phá.', 'e5 is now a real threat.', 'Giờ e5 là lời đe dọa thật sự.'],
          ['Develop and add support for e5.', 'Ra quân và hỗ trợ thêm cho e5.', 'Knight and pawn both cover it.', 'Mã và Tốt cùng khống chế ô đó.'],
          ['Put the rook behind the centre pawn.', 'Đặt Xe sau Tốt trung tâm.', 'White is a pawn up and organised.', 'Trắng hơn một Tốt và đội hình ngay ngắn.'],
        ],
      },
    ],
    takeaway: ['Black plays on two open files and one diagonal. White must finish development and get e5 in.', 'Đen chơi trên hai cột mở và một đường chéo. Trắng phải ra hết quân và đi được e5.'],
  },
  {
    id: 'closed-kings-indian',
    section: 'indian',
    title: ['Closed King’s Indian', 'Ấn Độ Vua đóng'],
    from: ['King’s Indian, Classical with d5; Mar del Plata', 'Ấn Độ Vua cổ điển với d5; biến Mar del Plata'],
    white: 'a2 b2 c4 d5 e4 f2 g2 h2',
    black: 'a7 b7 c7 d6 e5 f7 g6 h7',
    plans: {
      white: {
        arrows: ['c4c5', 'b2b4', 'f3d2', 'd2c4'],
        keys: ['c5', 'd6', 'c7'],
        points: [
          ['The chain points to the queenside: attack there with b4 and c5.', 'Chuỗi Tốt chỉ về cánh Hậu: tấn công ở đó bằng b4 và c5.'],
          ['Knight to c4 against d6, then open the c-file.', 'Mã tới c4 để đánh d6, rồi mở cột c.'],
          ['Keep an eye on e6 for a knight.', 'Để ý ô e6 cho Mã.'],
        ],
      },
      black: {
        arrows: ['f7f5', 'f5f4', 'g6g5', 'g5g4'],
        keys: ['f4', 'g4', 'g3'],
        points: [
          ['The chain points to the kingside: ...f5–f4, ...g5–g4.', 'Chuỗi Tốt chỉ về cánh Vua: ...f5–f4, ...g5–g4.'],
          ['Pieces follow: knight to g6, rook f7–g7, bishop f8 to protect d6.', 'Quân theo sau: Mã g6, Xe f7–g7, Tượng f8 giữ d6.'],
          ['Keep the light-squared bishop. It decides the attack on h3.', 'Giữ Tượng ô trắng. Nó quyết định đòn tấn công ở h3.'],
        ],
      },
    },
    trades: ['White likes to trade the bishop on c8. Without it Black’s attack often fails.', 'Trắng thích đổi con Tượng c8. Không có nó, đòn tấn công của Đen thường tịt.'],
    mistake: ['Stopping to defend. In this race a tempo is worth more than a pawn.', 'Dừng lại để thủ. Trong cuộc đua này, một nhịp quý hơn một Tốt.'],
    model: [
      {
        game: 'o0njTZQg',
        at: '10b',
        scene: ['Anand runs on the queenside, Nakamura on the kingside.', 'Anand chạy ở cánh Hậu, Nakamura chạy ở cánh Vua.'],
        notes: [
          ['Start.', 'Khởi động.', 'e4 is attacked, and the f-pawn is on its way.', 'e4 bị đánh, và Tốt f đã lên đường.'],
          ['Attack e4 again.', 'Đánh e4 thêm lần nữa.', 'White will have to protect it with f3.', 'Trắng sẽ phải giữ bằng f3.'],
          ['Bring the next pawn.', 'Đưa Tốt tiếp theo lên.', 'The storm has two pawns now.', 'Cơn bão giờ có hai Tốt.'],
          ['Support it.', 'Đỡ nó.', 'g5 is protected, so f4 comes without fear.', 'g5 đã được giữ, nên đi f4 không phải lo.'],
          ['Lock the centre.', 'Khóa trung tâm.', 'White cannot open the middle any more. Only the race counts.', 'Trắng không mở được giữa bàn nữa. Chỉ còn cuộc đua.'],
          ['Bring the knight behind the pawns.', 'Đưa Mã ra sau hàng Tốt.', 'It supports ...h5 and can jump to h4.', 'Nó hỗ trợ ...h5 và có thể nhảy vào h4.'],
          ['Slow White down with one capture.', 'Hãm Trắng lại bằng một nước ăn.', 'The bishop has to take, and pawn c7 gets rest.', 'Tượng phải ăn lại, và c7 được yên một lúc.'],
          ['Defend and attack with one rook move.', 'Vừa thủ vừa công bằng một nước Xe.', 'It covers c7 and is going to g7.', 'Nó giữ c7 và sẽ sang g7.'],
          ['Next pawn.', 'Thêm một Tốt.', 'Everything is ready for ...g4.', 'Mọi thứ sẵn sàng cho ...g4.'],
          ['Break through.', 'Phá cửa.', 'The next push goes to g3, right in front of the king. Black’s attack is faster.', 'Bước tiếp là g3, ngay trước mặt Vua. Đòn của Đen nhanh hơn.'],
        ],
      },
    ],
    practice: [
      {
        game: 'pDac8T3L',
        at: '9w',
        scene: ['White’s side with Kramnik. Expand, but keep an eye on e6.', 'Bên Trắng cùng Kramnik. Mở rộng, nhưng để ý ô e6.'],
        notes: [
          ['Start your side of the board.', 'Khởi động cánh của mình.', 'c5 is coming.', 'c5 sắp tới.'],
          ['The black knight wants f4. Say no.', 'Mã Đen muốn vào f4. Đừng cho.', 'f4 is covered.', 'Ô f4 đã được giữ.'],
          ['f5 has weakened a square. Go for it.', '...f5 đã làm yếu một ô. Nhắm vào đó.', 'e6 is one jump away.', 'Chỉ còn một bước nhảy là tới e6.'],
          ['Hold e4 with a piece.', 'Dùng quân giữ e4.', 'The bishop also gets a better diagonal.', 'Tượng cũng có đường chéo tốt hơn.'],
          ['Tuck the bishop in.', 'Cất Tượng vào chỗ an toàn.', 'It protects the king and still looks at e4.', 'Nó che Vua mà vẫn nhìn e4.'],
          ['Jump in.', 'Nhảy vào.', 'Black has to give the good bishop for this knight.', 'Đen phải đổi con Tượng tốt lấy Mã này.'],
          ['Take back.', 'Ăn lại.', 'Black’s attack has lost its best piece, and the light squares are yours.', 'Đòn tấn công của Đen mất quân tốt nhất, và các ô trắng thuộc về bạn.'],
        ],
      },
    ],
    takeaway: ['Attack where your pawn chain points. White: c5. Black: ...f4 and ...g4. Count tempi, not pawns.', 'Tấn công theo hướng chuỗi Tốt chỉ. Trắng: c5. Đen: ...f4 và ...g4. Đếm nhịp, đừng đếm Tốt.'],
  },
  {
    id: 'open-kings-indian',
    section: 'indian',
    title: ['Open King’s Indian', 'Ấn Độ Vua mở'],
    from: ['King’s Indian with ...exd4', 'Ấn Độ Vua với ...exd4'],
    white: 'a2 b2 c4 e4 f3 g2 h2',
    black: 'a7 b7 c6 d6 f7 g6 h7',
    plans: {
      white: {
        arrows: ['d1d6', 'c4c5', 'f3f4'],
        keys: ['d6', 'd5'],
        points: [
          ['Keep the space: c4 and e4 stop ...d5.', 'Giữ không gian: c4 và e4 ngăn ...d5.'],
          ['Pressure d6 along the open file.', 'Ép d6 dọc cột mở.'],
          ['If ...d5 comes too early, open the game: Black’s pieces are not ready.', 'Nếu ...d5 đến quá sớm, hãy mở thế: quân Đen chưa sẵn sàng.'],
        ],
      },
      black: {
        arrows: ['d6d5', 'f8e8', 'f6d7', 'd7c5'],
        keys: ['d5', 'e5', 'c5'],
        points: [
          ['The freeing break is ...d5, supported by ...c6 and a rook on e8.', 'Nước giải phóng là ...d5, được ...c6 và Xe e8 hỗ trợ.'],
          ['Knights use c5 and e5.', 'Mã dùng ô c5 và e5.'],
          ['Bishop g7 is a strong piece once the centre is open.', 'Tượng g7 rất mạnh khi trung tâm mở.'],
        ],
      },
    },
    trades: ['Trades relieve Black. White prefers to keep the tension.', 'Đổi quân giúp Đen nhẹ gánh. Trắng thích giữ thế căng.'],
    mistake: ['Breaking with ...d5 while the queenside pieces sleep.', 'Đột phá ...d5 khi quân cánh Hậu còn ngủ.'],
    model: [
      {
        game: 'M4b58hEK',
        at: '10w',
        scene: ['Wait with one useful move and see whether Black breaks.', 'Đi một nước chờ có ích và xem Đen có đột phá không.'],
        notes: [
          ['Leave the open diagonal.', 'Rời đường chéo hở.', 'No check on b6 or d4 will disturb you.', 'Không còn nước chiếu từ b6 hay d4 quấy rầy.'],
          ['Black broke at once. Open the centre.', 'Đen đột phá ngay. Hãy mở trung tâm.', 'You are ahead in development, so open lines are yours.', 'Bạn ra quân nhanh hơn, nên đường mở có lợi cho bạn.'],
          ['Pin the knight that guards d5.', 'Giằng con Mã giữ d5.', 'd5 has lost a defender.', 'd5 mất một quân giữ.'],
          ['Pin or press the second defender.', 'Ép tiếp quân giữ thứ hai.', 'Knight c6 and rook e8 stand on one diagonal.', 'Mã c6 và Xe e8 nằm trên một đường chéo.'],
        ],
      },
      {
        game: 'M4b58hEK',
        at: '15w',
        scene: ['Now collect. Every capture has a point.', 'Giờ thu hoạch. Nước ăn nào cũng có lý do.'],
        notes: [
          ['Remove one defender.', 'Loại một quân giữ.', 'The pawn takes back and blocks its own bishop.', 'Tốt ăn lại và tự chặn Tượng mình.'],
          ['Remove the other.', 'Loại quân còn lại.', 'Only pawn c6 guards d5 now, and rook e8 stands behind it.', 'd5 giờ chỉ còn Tốt c6 giữ, mà sau c6 là Xe e8.'],
          ['Take the pawn: look at e8 behind c6.', 'Ăn Tốt: hãy nhìn Xe e8 phía sau c6.', 'If c6 takes, the diagonal to the rook opens.', 'Nếu Tốt c6 ăn, đường chéo tới Xe mở ra.'],
          ['Take the rook.', 'Ăn Xe.', 'White has won the exchange.', 'Trắng lời chất (Xe đổi lấy quân nhẹ).'],
          ['Protect the bishop and stay active.', 'Giữ Tượng và vẫn chủ động.', 'The queen eyes d7 and f7.', 'Hậu nhòm d7 và f7.'],
          ['Go in.', 'Xông vào.', 'f7 and b7 are both attacked.', 'Cả f7 và b7 đều bị đánh.'],
        ],
      },
    ],
    practice: [
      {
        game: '3DRFiFaM',
        at: '8b',
        scene: ['Black’s side. Get ...d5 in while White is still arranging pieces.', 'Bên Đen. Đi được ...d5 khi Trắng còn đang sắp quân.'],
        notes: [
          ['Take the open file.', 'Chiếm cột mở.', 'e4 has to be protected with f3.', 'e4 phải được giữ bằng f3.'],
          ['Prepare the break.', 'Chuẩn bị đột phá.', '...d5 now has a pawn behind it.', '...d5 giờ có Tốt đỡ.'],
          ['Break.', 'Đột phá.', 'White’s centre disappears.', 'Trung tâm của Trắng tan biến.'],
          ['Take back.', 'Ăn lại.', 'You have open lines for bishop g7 and rook e8.', 'Bạn có đường mở cho Tượng g7 và Xe e8.'],
          ['Develop with a threat to d4.', 'Ra quân kèm đe dọa d4.', 'White has no time to win d5.', 'Trắng không kịp ăn d5.'],
          ['Take back and protect d5.', 'Ăn lại và giữ d5.', 'The pawns stand side by side again.', 'Hai Tốt lại đứng cạnh nhau.'],
          ['Take back.', 'Ăn lại.', 'The isolani is balanced by your active pieces.', 'Tốt cô lập được bù bằng quân hoạt động của bạn.'],
        ],
      },
    ],
    takeaway: ['One question: does ...d5 work? White delays it; Black prepares it with ...Re8 and ...c6.', 'Chỉ một câu hỏi: ...d5 có chạy không? Trắng trì hoãn, Đen chuẩn bị bằng ...Re8 và ...c6.'],
  },
];
