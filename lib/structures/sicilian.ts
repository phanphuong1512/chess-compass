import type { PawnStructure } from './types';

export const SICILIAN: PawnStructure[] = [
  {
    id: 'najdorf-e5',
    section: 'sicilian',
    title: ['Najdorf with ...e5', 'Najdorf với ...e5'],
    from: ['Sicilian Najdorf, Sveshnikov, Classical with ...e5', 'Sicilian Najdorf, Sveshnikov, Classical với ...e5'],
    white: 'a2 b2 c2 e4 f2 g2 h2',
    black: 'a6 b7 d6 e5 f7 g7 h7',
    plans: {
      white: {
        arrows: ['c3d5', 'g2g4', 'c1g5'],
        keys: ['d5', 'd6'],
        points: [
          ['The square d5 is the prize. Trade the pieces that guard it.', 'Ô d5 là phần thưởng. Hãy đổi các quân đang giữ nó.'],
          ['Castle long and push g4–g5 to chase knight f6 away from d5.', 'Nhập thành dài rồi đẩy g4–g5 để đuổi Mã f6 khỏi ô d5.'],
          ['Pressure d6 along the open file.', 'Ép Tốt d6 dọc cột mở.'],
        ],
      },
      black: {
        arrows: ['d6d5', 'c8e6', 'b7b5', 'a8c8'],
        keys: ['d5', 'c4'],
        points: [
          ['If ...d5 works, Black has solved every problem.', 'Nếu đi được ...d5, Đen đã giải quyết mọi vấn đề.'],
          ['Use the c-file and the square c4.', 'Dùng cột c và ô c4.'],
          ['Push ...b5 to chase knight c3, the guard of d5 and e4.', 'Đẩy ...b5 để đuổi Mã c3, quân giữ d5 và e4.'],
        ],
      },
    },
    trades: ['White wants to trade the light-squared bishops and knight f6. Black wants to keep them.', 'Trắng muốn đổi Tượng ô trắng và Mã f6. Đen muốn giữ chúng.'],
    mistake: ['Black gives away the bishop that watches d5, and a white knight lands there for ever.', 'Đen đổi mất con Tượng canh d5, và Mã Trắng vào đó vĩnh viễn.'],
    model: [
      {
        game: '8D6CuDTw',
        at: '8w',
        scene: ['Carlsen goes for the quick kingside attack.', 'Carlsen chọn tấn công nhanh ở cánh Vua.'],
        notes: [
          ['Develop and prepare to castle long.', 'Ra quân và chuẩn bị nhập thành dài.', 'The bishop also looks at b6, a hole in Black’s camp.', 'Tượng cũng nhìn vào b6, lỗ hổng trong trận địa Đen.'],
          ['Go after the guard of d5.', 'Nhắm vào quân đang giữ d5.', 'Next comes g5, and knight f6 has to leave.', 'Tiếp theo là g5, và Mã f6 phải đi.'],
          ['Chase it.', 'Đuổi nó.', 'The knight goes to d7, and d5 has one guard less.', 'Mã về d7, ô d5 mất một quân giữ.'],
          ['Support g5.', 'Đỡ Tốt g5.', 'The pawns also start to open lines against the king.', 'Hàng Tốt cũng bắt đầu mở đường về phía Vua.'],
          ['Clear the way to castle long.', 'Dọn đường nhập thành dài.', 'Only castling is missing now.', 'Giờ chỉ còn thiếu nhập thành.'],
          ['Open the f-file.', 'Mở cột f.', 'If Black takes, pawn d6 loses its neighbour.', 'Đen ăn thì Tốt d6 mất người bạn bên cạnh.'],
          ['Take back and look at d6.', 'Ăn lại và nhìn vào d6.', 'd6 is weak now: queen, bishop and soon a rook attack it.', 'd6 giờ yếu: Hậu, Tượng và sắp tới là Xe cùng đánh.'],
          ['King to safety, rook to the d-file, one move.', 'Vua an toàn, Xe vào cột d, chỉ một nước.', 'White is ready on the whole board; Black is not.', 'Trắng đã sẵn sàng trên cả bàn cờ, còn Đen thì chưa.'],
        ],
      },
    ],
    practice: [
      {
        game: 'GqXrV0hJ',
        at: '8w',
        scene: ['The other way: no attack, only the square d5.', 'Cách khác: không tấn công, chỉ nhắm ô d5.'],
        notes: [
          ['Attack the piece that guards d5.', 'Tấn công quân đang giữ d5.', 'Bishop for knight is a good trade here.', 'Đổi Tượng lấy Mã ở đây là có lợi.'],
          ['Remove it.', 'Loại nó đi.', 'Now only the bishop on e6 watches d5.', 'Giờ chỉ còn Tượng e6 canh d5.'],
          ['Clear the back rank and look at d6.', 'Dọn hàng cuối và nhìn vào d6.', 'You can castle on either side.', 'Bạn nhập thành bên nào cũng được.'],
          ['Bring the rook to the d-file at once.', 'Đưa ngay Xe vào cột d.', 'd6 has to be protected, so the bishop goes back to e7.', 'd6 cần được giữ, nên Tượng phải về e7.'],
          ['Take the square.', 'Chiếm lấy ô đó.', 'Black gives up the last guard to remove the knight.', 'Đen phải bỏ quân canh cuối cùng để loại Mã.'],
          ['Take back with a piece, not with the pawn.', 'Ăn lại bằng quân, không bằng Tốt.', 'The square stays open for your pieces, and d6 stays weak.', 'Ô này vẫn mở cho quân bạn, và d6 vẫn yếu.'],
        ],
      },
    ],
    takeaway: ['Count the guards of d5. White removes them, Black keeps them until ...d5 or ...b5 works.', 'Đếm quân giữ d5. Trắng loại dần, Đen giữ lại cho đến khi đi được ...d5 hoặc ...b5.'],
  },
  {
    id: 'najdorf-d5',
    section: 'sicilian',
    title: ['Najdorf with a white pawn on d5', 'Najdorf khi Tốt Trắng ở d5'],
    from: ['Najdorf or Sveshnikov after Nd5, ...Bxd5, exd5', 'Najdorf hoặc Sveshnikov sau Nd5, ...Bxd5, exd5'],
    white: 'a2 b2 c2 d5 f2 g2 h2',
    black: 'a6 b7 d6 e5 f7 g7 h7',
    plans: {
      white: {
        arrows: ['c4c5', 'c2c4', 'b2b4'],
        keys: ['c5', 'b6'],
        points: [
          ['Use the queenside majority: b4, c4 and c5.', 'Dùng đa số Tốt cánh Hậu: b4, c4 và c5.'],
          ['The two bishops become strong when the c-file opens.', 'Cặp Tượng mạnh lên khi cột c mở.'],
          ['Stop ...e4 and ...f5 from becoming an attack.', 'Đừng để ...e4 và ...f5 thành đòn tấn công.'],
        ],
      },
      black: {
        arrows: ['f7f5', 'e5e4', 'f6e8', 'e7g5'],
        keys: ['e4', 'f5'],
        points: [
          ['Use the kingside majority: ...f5 and ...e4 or ...f4.', 'Dùng đa số Tốt cánh Vua: ...f5 rồi ...e4 hoặc ...f4.'],
          ['Trade the bad bishop with ...Bg5.', 'Đổi Tượng xấu bằng ...Bg5.'],
          ['Hold up c4–c5 with a rook on c8 and a knight on d7.', 'Cản c4–c5 bằng Xe ở c8 và Mã ở d7.'],
        ],
      },
    },
    trades: ['Black wants the dark-squared bishops off. White keeps them to push c5.', 'Đen muốn đổi Tượng ô đen. Trắng giữ lại để đẩy c5.'],
    mistake: ['Waiting. Both sides have a majority, and the first one to move it takes over.', 'Ngồi chờ. Cả hai đều có đa số Tốt, ai đẩy trước thì giành thế chủ động.'],
    model: [
      {
        game: 'twY7ipWo',
        at: '19w',
        scene: ['White jumps to d5 to change the structure.', 'Trắng nhảy vào d5 để đổi cấu trúc.'],
        notes: [
          ['Force the trade.', 'Ép đổi quân.', 'The knight attacks e7 and f6, so Black has to take.', 'Mã đánh cả e7 lẫn f6, nên Đen phải ăn.'],
          ['Take with the pawn and gain a tempo.', 'Ăn lại bằng Tốt và lời một nhịp.', 'Queen c6 has to move. Now White has more pawns on the queenside.', 'Hậu c6 phải chạy. Giờ Trắng có nhiều Tốt hơn ở cánh Hậu.'],
          ['Take the squares b4 and d4 from Black.', 'Lấy mất ô b4 và d4 của Đen.', 'The black rook runs out of squares on the fourth rank.', 'Xe Đen hết ô trên hàng 4.'],
          ['Protect d5 and prepare b4.', 'Giữ d5 và chuẩn bị b4.', 'The queen stands behind the pawns that will move.', 'Hậu đứng sau hàng Tốt sắp tiến.'],
          ['Start the majority.', 'Khởi động đa số Tốt.', 'Pawn a5 is protected, and c4–c5 is the next step.', 'Tốt a5 được giữ, và c4–c5 là bước tiếp theo.'],
        ],
      },
      {
        game: 'twY7ipWo',
        at: '28w',
        scene: ['Black has just taken on d5. White answers with the plan of the structure.', 'Đen vừa ăn d5. Trắng đáp lại bằng chính kế hoạch của cấu trúc này.'],
        notes: [
          ['Hit the queen and roll on.', 'Đánh Hậu và tiến tiếp.', 'One pawn is gone, but the others come with tempo.', 'Mất một Tốt, nhưng các Tốt khác tiến lên có nhịp.'],
          ['Break.', 'Đột phá.', 'The c-file opens for your rook and the diagonals for your bishops.', 'Cột c mở cho Xe, các đường chéo mở cho Tượng.'],
          ['Take back with tempo.', 'Ăn lại kèm nhịp.', 'The rook attacks the queen and heads for c8.', 'Xe đánh Hậu và nhắm tới c8.'],
          ['Chase the queen again.', 'Đuổi Hậu lần nữa.', 'Black can only block, and the bishop on c7 is then pinned.', 'Đen chỉ còn cách chắn, và Tượng c7 bị giằng.'],
          ['Pile up on the pin.', 'Dồn quân vào chỗ giằng.', 'Rook, queen and bishop all hit c7. It cannot be held.', 'Xe, Hậu và Tượng cùng đánh c7. Đen không giữ nổi.'],
        ],
      },
    ],
    practice: [
      {
        game: '0wWwaVJ3',
        at: '12b',
        scene: ['White has taken on d5 with the pawn. Start your majority on the other side.', 'Trắng đã ăn d5 bằng Tốt. Hãy khởi động đa số Tốt của bạn ở cánh kia.'],
        notes: [
          ['Prepare the pawn move that matters.', 'Chuẩn bị nước Tốt quan trọng.', 'After ...f5 you want to take back with this pawn.', 'Sau ...f5, bạn muốn có Tốt này để ăn lại.'],
          ['Clear the way for the f-pawn.', 'Dọn đường cho Tốt f.', 'From e8 the knight can go to g7 or back to f6.', 'Từ e8, Mã có thể sang g7 hoặc trở lại f6.'],
          ['Go.', 'Tiến.', 'Your majority is moving, and e4 is under your control.', 'Đa số Tốt đã chạy, và ô e4 do bạn khống chế.'],
          ['Trade the bishop that has no future.', 'Đổi con Tượng không có tương lai.', 'Your bishop was stuck behind d6 and e5. White’s was not.', 'Tượng bạn bị kẹt sau d6 và e5, còn Tượng Trắng thì không.'],
          ['Stop White’s own plan.', 'Chặn kế hoạch của Trắng.', 'The rook stands against c4–c5.', 'Xe đứng canh nước c4–c5.'],
        ],
      },
    ],
    takeaway: ['White runs with c4–c5, Black with ...f5–e4. It is a race, so count tempi.', 'Trắng chạy c4–c5, Đen chạy ...f5–e4. Đây là cuộc đua, hãy đếm nhịp.'],
  },
  {
    id: 'scheveningen',
    section: 'sicilian',
    title: ['Scheveningen', 'Scheveningen'],
    from: ['Sicilian Scheveningen, Najdorf with ...e6, Taimanov, Kan', 'Sicilian Scheveningen, Najdorf với ...e6, Taimanov, Kan'],
    white: 'a2 b2 c2 e4 f4 g2 h2',
    black: 'a6 b7 d6 e6 f7 g7 h7',
    plans: {
      white: {
        arrows: ['e4e5', 'f4f5', 'g2g4'],
        keys: ['e5', 'f5'],
        points: [
          ['e5 opens lines when knight f6 has no good square.', 'e5 mở đường khi Mã f6 không có ô tốt để lui.'],
          ['f5 attacks e6, the base of Black’s centre.', 'f5 đánh vào e6, chân đế của trung tâm Đen.'],
          ['g4–g5 chases the knight and starts the storm.', 'g4–g5 đuổi Mã và mở đầu cơn bão Tốt.'],
        ],
      },
      black: {
        arrows: ['d6d5', 'b7b5', 'c6a5', 'a5c4'],
        keys: ['c4', 'd5'],
        points: [
          ['The small centre d6–e6 covers c5, d5, e5 and f5.', 'Trung tâm nhỏ d6–e6 khống chế c5, d5, e5 và f5.'],
          ['Play on the c-file with ...b5 and a knight to c4.', 'Chơi trên cột c với ...b5 và Mã tới c4.'],
          ['Break with ...d5 or ...e5 when White attacks on the wing.', 'Khi Trắng tấn công cánh, đáp bằng ...d5 hoặc ...e5.'],
        ],
      },
    },
    trades: ['Trades ease Black’s cramped position. White keeps pieces for the attack.', 'Đổi quân giúp Đen bớt chật chội. Trắng giữ quân để tấn công.'],
    mistake: ['Black plays ...d5 when White can answer e5 and keep the bishops aimed at the king.', 'Đen đi ...d5 khi Trắng đáp được e5 mà Tượng vẫn nhắm vào Vua.'],
    model: [
      {
        game: 'zlbpDqPC',
        at: '9w',
        scene: ['White sets up behind f4 and waits for the moment to push.', 'Trắng bày quân sau f4 và chờ thời điểm đẩy Tốt.'],
        notes: [
          ['Step off the open diagonal.', 'Rời đường chéo hở.', 'After f4 there will be no checks from b6 or c5.', 'Sau f4 sẽ không còn nước chiếu từ b6 hay c5.'],
          ['Take space.', 'Chiếm không gian.', 'Both e5 and f5 are possible now.', 'Giờ cả e5 lẫn f5 đều có thể đi.'],
          ['Take back in the centre.', 'Ăn lại ở trung tâm.', 'The bishop on d4 supports e5 and looks at g7.', 'Tượng d4 hỗ trợ e5 và nhìn vào g7.'],
          ['Protect e4 and look at h7.', 'Giữ e4 và nhìn vào h7.', 'Two bishops now point at the black king.', 'Hai Tượng giờ cùng chỉ vào Vua Đen.'],
          ['Answer the break by going past it.', 'Đáp nước đột phá bằng cách đi vượt qua.', 'The centre is closed, and your kingside play is free.', 'Trung tâm đóng lại, và bạn thoải mái chơi cánh Vua.'],
          ['Ask the knight what it wants.', 'Hỏi con Mã muốn gì.', 'It is attacked and has to trade itself.', 'Nó bị tấn công và phải tự đổi.'],
          ['Take back and keep the bishop on d4.', 'Ăn lại mà vẫn giữ Tượng ở d4.', 'A doubled pawn is a small price for the attack.', 'Tốt chồng là cái giá nhỏ so với đòn tấn công.'],
          ['Prepare f5.', 'Chuẩn bị f5.', '...g6 has left dark squares, and f5 will open the rest.', '...g6 để hở các ô đen, và f5 sẽ mở nốt phần còn lại.'],
          ['Break.', 'Đột phá.', 'e6 and g6 are both hit.', 'Cả e6 và g6 đều bị đánh.'],
          ['Bring the reserves.', 'Gọi quân dự bị.', 'The rook can go to h3 or double on the f-file.', 'Xe có thể sang h3 hoặc chồng ở cột f.'],
        ],
      },
    ],
    practice: [
      {
        game: '3xttECHh',
        at: '10b',
        scene: ['White has put the knight on b3. Free your game and get the bishop to c6.', 'Trắng đã rút Mã về b3. Hãy giải tỏa thế cờ và đưa Tượng tới c6.'],
        notes: [
          ['Offer a trade and look at c4.', 'Mời đổi quân và nhìn vào c4.', 'If White does nothing, the knight goes to c4 with tempo.', 'Trắng không làm gì thì Mã vào c4 kèm nhịp.'],
          ['Trade.', 'Đổi.', 'One piece less, and Black has more room.', 'Bớt một cặp quân, Đen rộng chỗ hơn.'],
          ['Aim at e4.', 'Nhắm vào e4.', 'Bishop and knight attack the same pawn.', 'Tượng và Mã cùng đánh một Tốt.'],
          ['Connect the rooks.', 'Nối hai Xe.', 'From c7 the queen watches e5.', 'Từ c7, Hậu canh ô e5.'],
          ['Prepare the queenside push.', 'Chuẩn bị đẩy Tốt cánh Hậu.', '...b5 comes next, and knight c3 has to move.', 'Tiếp theo là ...b5, và Mã c3 phải đi.'],
        ],
      },
    ],
    takeaway: ['White asks “e5 or f5?”. Black keeps the small centre and hits back with ...d5, ...e5 or ...b5.', 'Trắng chọn e5 hoặc f5. Đen giữ trung tâm nhỏ và phản công bằng ...d5, ...e5 hoặc ...b5.'],
  },
  {
    id: 'hedgehog',
    section: 'sicilian',
    title: ['Hedgehog', 'Con nhím (Hedgehog)'],
    from: ['Symmetrical English, Sicilian Kan and Taimanov with c4', 'Anh đối xứng, Sicilian Kan và Taimanov với c4'],
    white: 'a2 b2 c4 e4 f2 g2 h2',
    black: 'a6 b6 d6 e6 f7 g7 h7',
    plans: {
      white: {
        arrows: ['a2a4', 'd1d6', 'f2f4'],
        keys: ['d6', 'b6'],
        points: [
          ['Keep the space and stop both breaks, ...b5 and ...d5.', 'Giữ không gian và ngăn cả hai nước đột phá ...b5 và ...d5.'],
          ['Double on the d-file against d6.', 'Chồng Xe ở cột d để ép d6.'],
          ['Do not hurry. Overextending is what Black waits for.', 'Đừng vội. Tiến quá đà là điều Đen đang chờ.'],
        ],
      },
      black: {
        arrows: ['d6d5', 'b6b5', 'd7e5'],
        keys: ['d5', 'b5'],
        points: [
          ['Wait behind the third-rank pawns with every piece protected.', 'Chờ sau hàng Tốt thứ ba, quân nào cũng được bảo vệ.'],
          ['Break with ...d5 or ...b5 the moment White’s pieces are loose.', 'Đột phá ...d5 hoặc ...b5 ngay khi quân Trắng lỏng lẻo.'],
          ['Queen to b8 or a8 behind bishop b7.', 'Hậu lùi về b8 hoặc a8, sau Tượng b7.'],
        ],
      },
    },
    trades: ['Black has less space but is not in a hurry to trade: the pieces are needed for the breaks.', 'Đen ít không gian nhưng không vội đổi: quân cần cho các nước đột phá.'],
    mistake: ['White pushes e5 or f5 without support, and the hedgehog’s pieces jump out.', 'Trắng đẩy e5 hoặc f5 khi chưa đủ quân đỡ, và quân của con nhím bung ra.'],
    model: [
      {
        game: 'uFXU77co',
        at: '14b',
        scene: ['Adams curls up. Every move protects something and prepares a break.', 'Adams cuộn mình lại. Nước nào cũng vừa bảo vệ vừa chuẩn bị đột phá.'],
        notes: [
          ['Put a rook behind d6.', 'Đặt Xe sau d6.', 'It protects the pawn now and supports ...d5 later.', 'Giờ nó giữ Tốt, sau này nó hỗ trợ ...d5.'],
          ['Go to e5 and touch c4 and f3.', 'Lên e5, chạm vào c4 và f3.', 'White has to spend a move on the queen.', 'Trắng phải mất một nước Hậu.'],
          ['Bring the other knight back into play.', 'Đưa Mã còn lại trở lại cuộc chơi.', 'It hits e4 together with bishop b7.', 'Nó cùng Tượng b7 đánh vào e4.'],
          ['Take g5 from White.', 'Lấy mất ô g5 của Trắng.', 'A useful waiting move.', 'Một nước chờ có ích.'],
          ['Hide the queen behind the pawns.', 'Giấu Hậu sau hàng Tốt.', 'She is off the c-file and still supports ...b5.', 'Hậu rời cột c mà vẫn hỗ trợ ...b5.'],
          ['Look at e4 through the pawn.', 'Nhìn tới e4 xuyên qua Tốt.', 'If the e-file opens, the rook is there.', 'Nếu cột e mở thì Xe đã ở sẵn đó.'],
          ['White pushed f4. Step back, nothing is lost.', 'Trắng đẩy f4. Lùi lại, chẳng mất gì.', 'White’s pawns are further forward and harder to protect.', 'Tốt Trắng tiến xa hơn nên khó giữ hơn.'],
          ['Finish the regrouping.', 'Hoàn tất việc sắp quân.', 'The bishop can go to g7, and every piece looks at the centre.', 'Tượng có thể sang g7, và quân nào cũng nhìn vào trung tâm.'],
        ],
      },
      {
        game: 'uFXU77co',
        at: '30b',
        scene: ['White lost patience and pushed e5. The quills come out.', 'Trắng mất kiên nhẫn và đẩy e5. Con nhím xù lông.'],
        notes: [
          ['Attack the pawn that went too far.', 'Đánh Tốt đã tiến quá xa.', 'e5 now has more attackers than defenders can bear.', 'e5 bị nhiều quân cùng tấn công.'],
          ['Take it.', 'Ăn nó.', 'The knight is protected by queen and bishop.', 'Mã được Hậu và Tượng bảo vệ.'],
          ['Take back.', 'Ăn lại.', 'The bishop on e5 looks at h2.', 'Tượng e5 nhìn vào h2.'],
          ['Move the bishop with check first.', 'Rút Tượng kèm chiếu trước đã.', 'Your rook was taken. The check wins the time to take back.', 'Xe bạn vừa bị ăn. Nước chiếu cho bạn thời gian ăn lại.'],
          ['Now take the rook.', 'Giờ thì ăn Xe.', 'Black is a pawn up with the safer king.', 'Đen hơn một Tốt và Vua an toàn hơn.'],
        ],
      },
    ],
    practice: [
      {
        game: 'aPZYIf9b',
        at: '13w',
        scene: ['Now squeeze the hedgehog. Target: d6.', 'Giờ hãy siết con nhím. Mục tiêu: d6.'],
        notes: [
          ['Attack the pawn and trade a defender.', 'Đánh Tốt và đổi bớt quân giữ.', 'Black gives up the good bishop from b7.', 'Đen phải bỏ con Tượng tốt ở b7.'],
          ['Take back in the centre.', 'Ăn lại ở trung tâm.', 'The queen attacks rook a8, so Black loses time.', 'Hậu đánh Xe a8, nên Đen mất một nhịp.'],
          ['Centralise the knight.', 'Đưa Mã ra trung tâm.', 'From d4 it holds b5 and looks at c6.', 'Từ d4 nó giữ ô b5 và nhìn vào c6.'],
          ['Prepare to double.', 'Chuẩn bị chồng Xe.', 'The rook makes room behind it.', 'Xe nhường chỗ phía sau.'],
          ['Double.', 'Chồng Xe.', 'Every white rook looks at d6 and Black is tied down.', 'Cả hai Xe nhìn vào d6, và Đen bị trói chân.'],
        ],
      },
    ],
    takeaway: ['Black is cramped but healthy. White must stop ...b5 and ...d5; Black must wait until one of them works.', 'Đen chật nhưng khỏe. Trắng phải ngăn ...b5 và ...d5; Đen phải chờ đến khi một trong hai nước đó chạy.'],
  },
  {
    id: 'maroczy-bind',
    section: 'sicilian',
    title: ['Maróczy bind', 'Gọng kìm Maróczy (Maróczy Bind)'],
    from: ['Accelerated Dragon with c4, some English and Benoni lines', 'Dragon gia tốc với c4, một số biến Anh và Benoni'],
    white: 'a2 b2 c4 e4 f2 g2 h2',
    black: 'a7 b7 d6 e7 f7 g6 h7',
    plans: {
      white: {
        arrows: ['c3d5', 'f2f4', 'b2b4'],
        keys: ['d5', 'b5'],
        points: [
          ['c4 and e4 hold d5. Put a knight there and squeeze.', 'c4 và e4 khống chế d5. Đặt Mã ở đó rồi siết.'],
          ['After ...Nxd5 take with a pawn and press on the c- or e-file.', 'Sau ...Nxd5, ăn lại bằng Tốt rồi ép trên cột c hoặc e.'],
          ['Avoid trades that give Black air.', 'Tránh các lần đổi quân giúp Đen dễ thở.'],
        ],
      },
      black: {
        arrows: ['a7a5', 'f6d7', 'd7c5', 'f7f5'],
        keys: ['c5', 'd4'],
        points: [
          ['Trade one or two pairs of minor pieces.', 'Đổi một hoặc hai cặp quân nhẹ.'],
          ['Knight to c5 with ...a5 so that b4 does not chase it.', 'Đưa Mã tới c5 và đi ...a5 để b4 không đuổi được.'],
          ['Break with ...b5 or ...f5.', 'Đột phá bằng ...b5 hoặc ...f5.'],
        ],
      },
    },
    trades: ['Space against no space: every trade helps Black.', 'Nhiều không gian đấu với ít không gian: mỗi lần đổi đều giúp Đen.'],
    mistake: ['Black breaks with ...b5 before the pieces are ready and just loses a pawn.', 'Đen đột phá ...b5 khi quân chưa sẵn sàng và chỉ mất Tốt.'],
    model: [
      {
        game: 'TNl7dz8l',
        at: '10w',
        scene: ['White has the bind. Keep it, then expand.', 'Trắng đã có gọng kìm. Giữ lấy, rồi mở rộng.'],
        notes: [
          ['Take back with the bishop.', 'Ăn lại bằng Tượng.', 'It neutralises bishop g7 on the long diagonal.', 'Nó hóa giải Tượng g7 trên đường chéo dài.'],
          ['Take g4 from Black.', 'Lấy mất ô g4 của Đen.', 'No knight or bishop will bother you there.', 'Không Mã hay Tượng nào quấy rầy bạn ở đó.'],
          ['Expand.', 'Mở rộng.', 'f5 will chase the bishop from e6.', 'f5 sẽ đuổi Tượng khỏi e6.'],
          ['Protect c3 and e4 at once.', 'Giữ cùng lúc c3 và e4.', 'Everything is covered before the attack starts.', 'Mọi thứ được giữ chắc trước khi tấn công.'],
          ['Give c4 a firm support.', 'Đỡ chắc cho c4.', 'Black’s pressure on the c-file hits a rock.', 'Sức ép của Đen trên cột c đâm vào đá.'],
        ],
      },
      {
        game: 'TNl7dz8l',
        at: '16w',
        scene: ['Black breaks with ...b5. Is it justified?', 'Đen đột phá ...b5. Có đủ cơ sở không?'],
        notes: [
          ['Accept.', 'Nhận.', 'Black counted on the open files.', 'Đen trông vào các cột mở.'],
          ['Take the second time.', 'Ăn tiếp lần nữa.', 'The knight is safe enough, and you are a pawn up.', 'Mã đủ an toàn, và bạn hơn một Tốt.'],
          ['Hold the knight.', 'Giữ Mã.', 'The passed a- and b-pawns will be the winning asset.', 'Các Tốt a và b sẽ là vốn để thắng.'],
          ['Bring the last rook.', 'Đưa Xe cuối vào.', 'All pieces protect each other.', 'Quân nào cũng bảo vệ lẫn nhau.'],
          ['Take back with the a-pawn.', 'Ăn lại bằng Tốt a.', 'A protected passed pawn on b5. The break failed.', 'Tốt thông ở b5 lại có quân giữ. Nước đột phá đã thất bại.'],
        ],
      },
    ],
    practice: [
      {
        game: 'SpUtMMA3',
        at: '9b',
        scene: ['Now live inside the bind. Trade, then find c5.', 'Giờ hãy sống trong gọng kìm. Đổi quân, rồi tìm ô c5.'],
        notes: [
          ['Prepare a home for the bishop.', 'Chuẩn bị chỗ đứng cho Tượng.', 'It is going to c6 after a trade.', 'Nó sẽ tới c6 sau khi đổi quân.'],
          ['Trade a pair of knights.', 'Đổi một cặp Mã.', 'Less wood in a small house.', 'Nhà chật thì bớt đồ.'],
          ['Aim at e4.', 'Nhắm vào e4.', 'White has to protect it with f3.', 'Trắng phải giữ nó bằng f3.'],
          ['Prepare the outpost.', 'Chuẩn bị tiền đồn.', 'b4 will no longer be easy for White.', 'Từ giờ Trắng khó đi b4.'],
          ['Head for c5 and offer the bishop trade.', 'Hướng tới c5 và mời đổi Tượng.', 'Bishop g7 now looks at bishop d4.', 'Tượng g7 giờ nhìn vào Tượng d4.'],
          ['Take the outpost.', 'Chiếm tiền đồn.', 'The knight is stable, and Black can breathe.', 'Mã đứng vững, và Đen đã dễ thở.'],
        ],
      },
    ],
    takeaway: ['White: d5 and no trades. Black: trades, ...a5 and a knight on c5, and a break only when it is ready.', 'Trắng: ô d5 và không đổi quân. Đen: đổi quân, ...a5, Mã c5, và chỉ đột phá khi đã sẵn sàng.'],
  },
];
