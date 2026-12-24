import type { PawnStructure } from './types';

export const QUEENS_PAWN: PawnStructure[] = [
  {
    id: 'isolani',
    section: 'queens-pawn',
    title: ['Isolated queen’s pawn', 'Tốt d cô lập (Isolani)'],
    from: ['Queen’s Gambit Accepted, Tarrasch, Panov, c3 Sicilian', 'Gambit Hậu tiếp nhận, Tarrasch, Panov, Sicilian c3'],
    white: 'a2 b2 d4 f2 g2 h2',
    black: 'a7 b7 e6 f7 g7 h7',
    plans: {
      white: {
        arrows: ['d4d5', 'f3e5', 'd3h7'],
        keys: ['e5', 'd5'],
        points: [
          ['Use the free pieces now: knight to e5, queen and bishop lined up against h7.', 'Tận dụng quân thoáng ngay: Mã lên e5, Hậu và Tượng xếp hàng nhắm h7.'],
          ['Break with d5 when Black cannot blockade it. It opens lines for every white piece.', 'Đột phá d5 khi Đen chưa kịp phong tỏa. Mọi quân Trắng đều được mở đường.'],
          ['Rooks belong on e1 and d1 (or c1), behind the action.', 'Xe đứng ở e1 và d1 (hoặc c1), ngay sau chỗ giao tranh.'],
        ],
      },
      black: {
        arrows: ['f6d5', 'c6e7', 'd8d4'],
        keys: ['d5', 'd4'],
        points: [
          ['Put a knight on d5 and keep it there. A blocked isolani is only a weakness.', 'Đặt Mã ở d5 và giữ nó ở đó. Tốt cô lập bị chặn thì chỉ còn là điểm yếu.'],
          ['Trade minor pieces: each trade takes away attack and leaves the pawn.', 'Đổi quân nhẹ: mỗi lần đổi là bớt một quân tấn công, còn Tốt yếu vẫn ở lại.'],
          ['Then line up on the d-file and attack d4.', 'Sau đó xếp quân dọc cột d và đánh d4.'],
        ],
      },
    },
    trades: ['Trades help Black. White keeps queens and at least one pair of knights on.', 'Đổi quân có lợi cho Đen. Trắng nên giữ Hậu và ít nhất một cặp Mã.'],
    mistake: ['Playing slowly with the isolani. If nothing happens by move 25 the ending is unpleasant.', 'Có Tốt cô lập mà chơi chậm. Đến nước 25 chưa làm gì được thì tàn cuộc rất khó chịu.'],
    model: [
      {
        game: 'l11xQ8Ke',
        at: '11w',
        scene: ['The pieces are out. White builds the battery against h7.', 'Quân đã ra hết. Trắng dựng giàn pháo nhắm vào h7.'],
        notes: [
          ['Take b4 away from the black knight first.', 'Trước hết lấy mất ô b4 của Mã Đen.', 'Without Nb4 Black cannot chase your bishop or reach d5 that way.', 'Không có Nb4, Đen không đuổi được Tượng và cũng mất một đường tới d5.'],
          ['Pressure the knight that guards h7 and d5.', 'Gây sức ép lên Mã đang giữ h7 và d5.', 'Knight f6 now has two jobs and one attacker.', 'Mã f6 giờ có hai việc phải làm và một quân đang dòm ngó.'],
          ['Make room for the queen in front of the bishop.', 'Nhường chỗ để Hậu đứng trước Tượng.', 'On c2 the bishop still looks at h7.', 'Ở c2, Tượng vẫn nhìn vào h7.'],
          ['Complete the battery.', 'Hoàn thành giàn pháo.', 'Mate on h7 is the threat, so Black has to weaken the dark squares with ...g6.', 'Dọa chiếu hết ở h7, nên Đen phải đi ...g6 và làm yếu các ô đen.'],
          ['Occupy the hole that ...g6 left.', 'Chiếm ngay lỗ hổng mà ...g6 để lại.', 'The bishop hits f8 and the black king has lost its shield.', 'Tượng đánh vào f8, và Vua Đen mất lớp che chắn.'],
        ],
      },
      {
        game: 'l11xQ8Ke',
        at: '20w',
        scene: ['Nine moves later the queen has come to d5. Time to cash in.', 'Vài nước sau, Hậu Đen đã ra d5. Đến lúc thu hoạch.'],
        notes: [
          ['Chase the queen and aim at e6 and f7.', 'Đuổi Hậu, đồng thời nhắm e6 và f7.', 'The bishop comes to its best diagonal with gain of time.', 'Tượng về đường chéo đẹp nhất mà còn lời một nhịp.'],
          ['The knight goes to the square every isolani promises.', 'Mã lên đúng ô mà Tốt cô lập nào cũng hứa hẹn.', 'It attacks c6 and f7 at once, and Black has to give up the dark-squared bishop for it.', 'Nó đánh cả c6 lẫn f7, và Đen phải đổi Tượng ô đen để loại nó.'],
          ['Take back with the pawn.', 'Ăn lại bằng Tốt.', 'The isolani is gone, and rook d1 now attacks the queen on an open file.', 'Tốt cô lập biến mất, và Xe d1 tấn công Hậu trên cột vừa mở.'],
          ['Pin the knight against the queen.', 'Giằng Mã với Hậu.', 'Black’s pieces are tied to c6 while b6 hangs.', 'Quân Đen bị buộc vào c6, trong khi b6 bỏ trống.'],
          ['Collect the first pawn.', 'Ăn Tốt đầu tiên.', 'White has kept the activity and is now a pawn up.', 'Trắng vẫn hoạt động mạnh hơn, lại hơn một Tốt.'],
          ['And break in on e6.', 'Và phá vào e6.', 'Bishop and rooks take over. The game was over four moves later.', 'Tượng và các Xe làm chủ. Ván cờ kết thúc sau bốn nước nữa.'],
        ],
      },
    ],
    practice: [
      {
        game: 'KhwIdLXZ',
        at: '10b',
        scene: ['Now play against the isolani. Block it, trade, then attack it.', 'Giờ hãy chơi chống lại Tốt cô lập: chặn, đổi quân, rồi mới đánh nó.'],
        notes: [
          ['Aim a bishop at the pawn.', 'Cho Tượng nhắm vào Tốt cô lập.', 'From f6 the bishop looks straight at d4.', 'Từ f6, Tượng nhìn thẳng vào d4.'],
          ['Add a second guard to the blockading square.', 'Thêm một quân giữ ô phong tỏa.', 'With knights on e7 and d5 the pawn will never move.', 'Có Mã ở e7 và d5, Tốt này không bao giờ tiến được.'],
          ['White eyes h7. Give the king some air.', 'Trắng đang nhòm h7. Cho Vua chút không khí.', 'The battery now bites on nothing, and no dark-square hole appears.', 'Giàn pháo giờ đánh vào chỗ trống, mà không để lộ lỗ hổng ô đen.'],
          ['Trade a pair of knights.', 'Đổi một cặp Mã.', 'One attacker less for White.', 'Trắng bớt một quân tấn công.'],
          ['Bring the other knight to attack the pawn.', 'Đưa Mã còn lại vào đánh Tốt.', 'd4 is now attacked by bishop, knight and queen.', 'Giờ Tượng, Mã và Hậu cùng đánh d4.'],
        ],
      },
    ],
    takeaway: ['With the isolani: act early. Against it: block d5, trade pieces, then attack d4.', 'Có Tốt cô lập: hành động sớm. Chống lại nó: chặn d5, đổi quân, rồi đánh d4.'],
  },
  {
    id: 'hanging-pawns',
    section: 'queens-pawn',
    title: ['Hanging pawns', 'Cặp Tốt treo (Hanging Pawns)'],
    from: ['Queen’s Gambit Declined (Tartakower), Queen’s Indian', 'Gambit Hậu từ chối (Tartakower), Ấn Độ cánh Hậu'],
    white: 'a2 b2 e3 f2 g2 h2',
    black: 'a7 c5 d5 f7 g7 h7',
    plans: {
      white: {
        arrows: ['e3e4', 'f3d4', 'c1c5'],
        keys: ['c5', 'd5', 'd4'],
        points: [
          ['Press both pawns from the front with rooks on c1 and d1.', 'Dùng Xe ở c1 và d1 ép cả hai Tốt từ phía trước.'],
          ['Hit them with e4 or b3–b4 so that one has to move. Then the other is weak.', 'Đánh bằng e4 hoặc b4 để một Tốt phải tiến. Khi đó Tốt còn lại thành yếu.'],
          ['Trade the pieces that defend them.', 'Đổi các quân đang bảo vệ chúng.'],
        ],
      },
      black: {
        arrows: ['d5d4', 'c5c4', 'b8b2'],
        keys: ['e4', 'b2'],
        points: [
          ['Keep them side by side: together they take c4, d4, b4 and e4.', 'Giữ chúng đứng cạnh nhau: cả hai cùng khống chế b4, c4, d4 và e4.'],
          ['Look for ...d4 to open lines for the pieces behind.', 'Tìm thời điểm ...d4 để mở đường cho quân phía sau.'],
          ['Use the b-file against b2.', 'Dùng cột b để ép b2.'],
        ],
      },
    },
    trades: ['Each trade helps the side that attacks the pawns.', 'Mỗi lần đổi quân đều có lợi cho bên đánh cặp Tốt.'],
    mistake: ['Pushing one pawn without a concrete gain. The square beside it is lost for good.', 'Đẩy một Tốt mà không được gì cụ thể. Ô bên cạnh sẽ mất vĩnh viễn.'],
    model: [
      {
        game: 'rWrwdkZw',
        at: '18w',
        scene: ['Fischer’s queen on a3 pins pawn c5 to queen e7. That is the chance to break the pair.', 'Hậu a3 của Fischer đang giằng Tốt c5 với Hậu e7. Đây là lúc phá cặp Tốt.'],
        notes: [
          ['Go to d4 although a pawn seems to guard it.', 'Nhảy vào d4 dù có vẻ Tốt đang giữ ô đó.', 'The c5-pawn is pinned, so the knight is safe and looks at e6.', 'Tốt c5 bị giằng nên Mã an toàn và nhìn vào e6.'],
          ['Take the bishop that holds d5.', 'Ăn Tượng đang giữ d5.', 'Black takes back with the f-pawn, and the light squares are yours.', 'Đen ăn lại bằng Tốt f, và các ô trắng thuộc về bạn.'],
          ['Strike at the pair.', 'Đánh vào cặp Tốt.', 'Black has to decide, and ...d4 leaves c4 to your bishop for the rest of the game.', 'Đen phải chọn, và ...d4 nhường ô c4 cho Tượng bạn đến hết ván.'],
          ['Now use your own majority on the kingside.', 'Giờ dùng đa số Tốt của mình ở cánh Vua.', 'The black pawns are fixed; yours can move.', 'Tốt Đen đứng im, còn Tốt bạn thì đi được.'],
          ['Gain space and fix e6.', 'Chiếm không gian và khóa Tốt e6.', 'e6 is now a target that cannot run.', 'e6 thành mục tiêu không chạy được.'],
          ['Put the bishop on its dream square.', 'Đưa Tượng vào ô mơ ước.', 'No black pawn can ever chase it from c4.', 'Không Tốt Đen nào đuổi được nó khỏi c4.'],
          ['Add the queen to the attack on e6.', 'Thêm Hậu vào mũi đánh e6.', 'Queen and bishop hit the same pawn from two diagonals.', 'Hậu và Tượng đánh cùng một Tốt từ hai đường chéo.'],
          ['One quiet move before f5.', 'Một nước yên tĩnh trước khi f5.', 'The bishop is anchored, and Black can only wait for f5.', 'Tượng được neo chắc, Đen chỉ còn biết chờ f5.'],
        ],
      },
    ],
    practice: [
      {
        game: 'A0LGXTF7',
        at: '15b',
        scene: ['This time the hanging pawns are yours. Kasparov makes them work.', 'Lần này cặp Tốt treo là của bạn. Xem Kasparov khiến chúng có ích thế nào.'],
        notes: [
          ['Accept the pair.', 'Nhận lấy cặp Tốt.', 'c5 and d5 take the centre squares, and the b-file opens for your rook.', 'c5 và d5 giữ trung tâm, còn cột b mở cho Xe bạn.'],
          ['Gain space on the side where your rooks will play.', 'Chiếm không gian ở cánh mà Xe bạn sẽ hoạt động.', 'The a-pawn no longer needs protection on a7.', 'Tốt a không còn phải giữ ở a7 nữa.'],
          ['Finish development behind the pawns.', 'Ra nốt quân phía sau cặp Tốt.', 'The knight protects c5.', 'Mã bảo vệ c5.'],
          ['Change files with the rook: where is White’s weakness?', 'Cho Xe đổi cột: điểm yếu của Trắng ở đâu?', 'b2 is the target that balances your pawns.', 'b2 là mục tiêu bù lại cho cặp Tốt của bạn.'],
          ['Push now that it gains something concrete.', 'Giờ mới đẩy Tốt, vì nó đem lại thứ cụ thể.', 'b2 is fixed on an open file, and the rook on b3 is attacked.', 'b2 bị cố định trên cột mở, và Xe b3 bị tấn công.'],
        ],
      },
    ],
    takeaway: ['Side by side they are strong, one step apart they are weak. Everything is about forcing or avoiding that step.', 'Đứng cạnh nhau thì mạnh, lệch nhau thì yếu. Mọi kế hoạch đều xoay quanh việc ép hoặc tránh nước đẩy đó.'],
  },
  {
    id: 'carlsbad',
    section: 'queens-pawn',
    title: ['Carlsbad structure', 'Cấu trúc Carlsbad'],
    from: ['Queen’s Gambit Declined, Exchange Variation', 'Gambit Hậu từ chối, biến Đổi quân'],
    white: 'a2 b2 d4 e3 f2 g2 h2',
    black: 'a7 b7 c6 d5 f7 g7 h7',
    plans: {
      white: {
        arrows: ['b4b5', 'b2b4', 'f2f3', 'e3e4'],
        keys: ['c6', 'c5'],
        points: [
          ['The minority attack: b4–b5 breaks c6 and leaves Black a weak pawn.', 'Tấn công thiểu số: b4–b5 phá c6 và để lại cho Đen một Tốt yếu.'],
          ['Or play in the centre with f3 and e4.', 'Hoặc đánh trung tâm bằng f3 và e4.'],
          ['After b5 the rooks go to c1 and b1 against c6.', 'Sau b5, Xe về c1 và b1 để ép c6.'],
        ],
      },
      black: {
        arrows: ['f6e4', 'b7b5', 'd7b6', 'b6c4'],
        keys: ['e4', 'c4'],
        points: [
          ['Use e4 for a knight and attack on the kingside.', 'Dùng ô e4 cho Mã và tấn công cánh Vua.'],
          ['Stop b5 with ...a5 or ...b5, then send a knight to c4.', 'Chặn b5 bằng ...a5 hoặc ...b5, rồi đưa Mã tới c4.'],
          ['Trade the light-squared bishops to make c4 and e4 safer.', 'Đổi Tượng ô trắng để ô c4 và e4 an toàn hơn.'],
        ],
      },
    },
    trades: ['Fewer pieces help White’s minority attack; Black needs pieces for the kingside.', 'Ít quân thì đòn thiểu số của Trắng mạnh hơn; Đen cần quân để đánh cánh Vua.'],
    mistake: ['Letting b5 happen without counterplay. A weak c6 lasts for the whole game.', 'Để Trắng đi b5 mà không có phản công. Tốt c6 yếu sẽ theo Đen hết ván.'],
    model: [
      {
        game: 'xFoyNgPf',
        at: '15w',
        scene: ['Black has played ...a5 and ...b5 to stop the minority attack. That leaves c6 and c5 behind.', 'Đen đã đi ...a5 và ...b5 để chặn đòn thiểu số. Cái giá là c6 và c5 bị bỏ lại.'],
        notes: [
          ['Bring the knight back to find a better road.', 'Rút Mã về để tìm đường tốt hơn.', 'On a4 it was attacked; from c3 it can reach b4.', 'Ở a4 nó bị tấn công; từ c3 nó tới được b4.'],
          ['Head for the square in front of the black pawns.', 'Hướng tới ô trước mặt hàng Tốt Đen.', 'b4 looks at c6, the backward pawn.', 'Ô b4 nhìn thẳng vào Tốt lạc hậu c6.'],
          ['Attack c6.', 'Đánh vào c6.', 'Black gives up the good bishop to be rid of the knight.', 'Đen phải đổi Tượng tốt để loại con Mã.'],
          ['Take back towards the a-file.', 'Ăn lại để mở cột a.', 'The rook wakes up, and c5 is under your control.', 'Xe thức dậy, và ô c5 do bạn khống chế.'],
          ['Open the file fully.', 'Mở hẳn cột đó ra.', 'Pawn a4 was the only thing in the rook’s way.', 'Tốt a4 là thứ duy nhất cản Xe.'],
          ['Take back with the queen.', 'Ăn lại bằng Hậu.', 'Rook a1 has the open file, and pawns b5 and c6 stay weak.', 'Xe a1 có cột mở, còn Tốt b5 và c6 vẫn yếu.'],
          ['Keep the good bishop.', 'Giữ Tượng tốt.', 'With two bishops and the a-file White can press for a long time.', 'Có cặp Tượng và cột a, Trắng ép được rất lâu.'],
        ],
      },
    ],
    practice: [
      {
        game: 'MgiZSJUJ',
        at: '11b',
        scene: ['White prepares e4 with f3. Answer in the centre, but not at once.', 'Trắng chuẩn bị e4 bằng f3. Hãy đáp trả ở trung tâm, nhưng đừng vội.'],
        notes: [
          ['Take space where White wanted to attack.', 'Chiếm không gian ngay nơi Trắng định tấn công.', 'No minority attack any more, and the bishop gets b7.', 'Không còn đòn thiểu số, và Tượng có ô b7.'],
          ['Protect the centre with the bishop.', 'Dùng Tượng củng cố trung tâm.', 'It will be strong as soon as c6 moves.', 'Tượng sẽ mạnh ngay khi Tốt c6 rời đi.'],
          ['Ask the bishop on g5 a question.', 'Hỏi thăm Tượng g5.', 'After Bh4 it is further away from the queenside.', 'Sau Bh4, nó xa cánh Hậu hơn.'],
          ['Bring the knight closer to d4.', 'Đưa Mã tới gần d4.', 'From e6 it presses d4 and supports the coming break.', 'Từ e6 nó ép d4 và hỗ trợ nước đột phá sắp tới.'],
          ['Put the rook behind the pawn that will move.', 'Đặt Xe sau Tốt sắp tiến.', 'The c-file will open onto queen c2.', 'Cột c sẽ mở thẳng vào Hậu c2.'],
          ['Now break.', 'Giờ thì đột phá.', 'White’s centre is hit before e4 was ever played.', 'Trung tâm Trắng bị đánh trước khi kịp đi e4.'],
        ],
      },
    ],
    takeaway: ['White asks one question here: b5 or e4? Black’s answer is a knight on c4 or e4, or the break ...c5.', 'Trắng có hai hướng: b5 hoặc e4. Đen đáp bằng Mã ở c4 hoặc e4, hay đột phá ...c5.'],
  },
  {
    id: 'stonewall',
    section: 'queens-pawn',
    title: ['Stonewall', 'Bức tường đá (Stonewall)'],
    from: ['Dutch Defence, Stonewall', 'Phòng thủ Hà Lan, biến Stonewall'],
    white: 'a2 b3 c4 d4 e3 f2 g3 h2',
    black: 'a7 b7 c6 d5 e6 f5 g7 h7',
    plans: {
      white: {
        arrows: ['f3e5', 'd2f3', 'c4c5', 'b3b4'],
        keys: ['e5', 'f4'],
        points: [
          ['The hole on e5 is yours: put a knight there and support it with another.', 'Lỗ hổng e5 là của bạn: đặt Mã ở đó và dùng Mã kia hỗ trợ.'],
          ['Trade the dark-squared bishops, for example with Ba3.', 'Đổi Tượng ô đen, chẳng hạn bằng Ba3.'],
          ['Open the queenside with cxd5 or b4–b5.', 'Mở cánh Hậu bằng cxd5 hoặc b4–b5.'],
        ],
      },
      black: {
        arrows: ['f6e4', 'c8b7', 'f8f6', 'f6h6'],
        keys: ['e4'],
        points: [
          ['The knight on e4 is the pride of the position.', 'Mã ở e4 là niềm tự hào của thế trận.'],
          ['Free the light-squared bishop by ...b6 and ...Bb7 or ...Bd7–e8–h5.', 'Giải phóng Tượng ô trắng bằng ...b6, ...Bb7 hoặc ...Bd7–e8–h5.'],
          ['Play ...a5–a4 or a rook lift on the kingside.', 'Chơi ...a5–a4, hoặc nhấc Xe sang cánh Vua.'],
        ],
      },
    },
    trades: ['White wants the dark-squared bishops off. Black likes to trade the knight that reaches e5.', 'Trắng muốn đổi Tượng ô đen. Đen muốn đổi con Mã vào được e5.'],
    mistake: ['Black forgets the bishop on c8. With it asleep Black plays a piece down.', 'Đen bỏ quên Tượng c8. Tượng ngủ thì coi như chơi thiếu một quân.'],
    model: [
      {
        game: 'YSvU3Ibw',
        at: '12b',
        scene: ['Carlsen has the Stonewall with the bishop already on b7. White’s knight sits on e5.', 'Carlsen cầm Stonewall, Tượng đã ra b7. Mã Trắng đang ngồi ở e5.'],
        notes: [
          ['Develop the last piece.', 'Ra nốt quân cuối.', 'From a6 the knight can reach c5 or b4.', 'Từ a6, Mã tới được c5 hoặc b4.'],
          ['Trade the strong knight.', 'Đổi con Mã mạnh.', 'White has just moved the other knight back, so the pawn must take. Pawn e5 blocks bishop b2 and gives up d4.', 'Trắng vừa rút Mã kia về nên phải ăn lại bằng Tốt. Tốt e5 chặn Tượng b2 và bỏ ô d4.'],
          ['Take your own outpost.', 'Chiếm tiền đồn của mình.', 'No white pawn can chase this knight quickly.', 'Không Tốt Trắng nào đuổi nhanh được con Mã này.'],
          ['Open the queenside, where your pieces stand better.', 'Mở cánh Hậu, nơi quân bạn đứng tốt hơn.', 'Pawn b3 is attacked, and the a-file is about to open.', 'Tốt b3 bị đánh, và cột a sắp mở.'],
          ['Open the file.', 'Mở cột.', 'Rook a8 is developed without having moved.', 'Xe a8 tham chiến mà chưa cần đi nước nào.'],
          ['Bring the queen to the weak pawn.', 'Đưa Hậu tới Tốt yếu.', 'b3 is hard to protect, and more pieces are coming.', 'b3 rất khó giữ, và quân Đen khác sắp tới giúp.'],
          ['Take back and keep a wedge on e4.', 'Ăn lại và giữ cái nêm ở e4.', 'Bishop g2 looks at a wall.', 'Tượng g2 chỉ còn nhìn vào tường.'],
          ['Attack b3 again.', 'Đánh b3 thêm lần nữa.', 'Knight and queen hit the same pawn, and all your pieces are active.', 'Mã và Hậu cùng đánh một Tốt, và quân nào của bạn cũng hoạt động.'],
        ],
      },
    ],
    practice: [
      {
        game: 'RRqhS3rB',
        at: '8w',
        scene: ['Now you face the wall. Prepare the knight’s square on e5.', 'Giờ bạn đối mặt với bức tường. Hãy chuẩn bị ô e5 cho Mã.'],
        notes: [
          ['Put the bishop behind e5.', 'Đặt Tượng phía sau ô e5.', 'It supports the outpost from b2.', 'Từ b2 nó hỗ trợ tiền đồn.'],
          ['Bring the second knight so that it can replace the first.', 'Đưa Mã thứ hai ra để thay thế con thứ nhất.', 'One goes to e5, the other to f3.', 'Một con lên e5, con kia về f3.'],
          ['Occupy the hole.', 'Chiếm lỗ hổng.', 'Black cannot chase it with a pawn.', 'Đen không có Tốt nào đuổi được nó.'],
          ['Bring a rook to the file that can open.', 'Đưa Xe vào cột có thể mở.', 'cxd5 is now a real option.', 'Giờ cxd5 trở thành một lựa chọn thật sự.'],
          ['Support the outpost.', 'Hỗ trợ tiền đồn.', 'If Black takes on e5 you take back with a piece.', 'Nếu Đen ăn e5, bạn ăn lại bằng quân.'],
          ['Cement the centre.', 'Củng cố trung tâm.', 'd4 is solid, and every white piece is on a good square.', 'd4 vững, và quân Trắng nào cũng đứng đẹp.'],
        ],
      },
    ],
    takeaway: ['e5 for White, e4 for Black. Whoever trades the other side’s outpost piece on good terms is better.', 'Trắng có e5, Đen có e4. Bên nào đổi được quân tiền đồn của đối phương có lợi hơn thì bên đó tốt hơn.'],
  },
  {
    id: 'slav',
    section: 'queens-pawn',
    title: ['Slav formation', 'Cấu trúc Slav'],
    from: ['Slav, Queen’s Gambit Accepted lines, some Catalans', 'Slav, một số biến Gambit Hậu tiếp nhận và Catalan'],
    white: 'a4 b2 d4 e3 f2 g2 h2',
    black: 'a7 b7 c6 e6 f7 g7 h7',
    plans: {
      white: {
        arrows: ['e3e4', 'd4d5', 'f3h4'],
        keys: ['e4', 'd5'],
        points: [
          ['Win the bishop pair with Nh4 when the bishop stands on f5 or g6.', 'Khi Tượng Đen ở f5 hoặc g6, dùng Nh4 để giành cặp Tượng.'],
          ['Prepare e4 to use the extra centre pawn.', 'Chuẩn bị e4 để dùng Tốt trung tâm dư.'],
          ['Stop ...c5 and ...e5, or open the game for the bishops after them.', 'Ngăn ...c5 và ...e5, hoặc mở thế cho cặp Tượng sau đó.'],
        ],
      },
      black: {
        arrows: ['c6c5', 'e6e5', 'b8d7'],
        keys: ['c5', 'e5'],
        points: [
          ['One freeing break must come: ...c5 or ...e5.', 'Phải có một nước giải phóng: ...c5 hoặc ...e5.'],
          ['The knight on b4 or bishop on b4 uses the hole left by a4.', 'Quân ở b4 tận dụng lỗ hổng mà a4 để lại.'],
          ['Put the rooks on d8 and c8 before you open the centre.', 'Đặt Xe ở d8 và c8 trước khi mở trung tâm.'],
        ],
      },
    },
    trades: ['Black has less space, so trades help Black, except the one that gives White two bishops.', 'Đen ít không gian nên đổi quân có lợi cho Đen, trừ lần đổi khiến Trắng có cặp Tượng.'],
    mistake: ['Breaking with ...c5 while a white bishop looks at b7 or a loose piece stands on b4.', 'Đột phá ...c5 khi Tượng Trắng đang nhìn b7 hoặc còn quân lỏng ở b4.'],
    model: [
      {
        game: 'vj7xt7WX',
        at: '9w',
        scene: ['Black’s bishop is outside the pawn chain on f5. Go and get it.', 'Tượng Đen đã ra ngoài hàng Tốt, đứng ở f5. Hãy bắt lấy nó.'],
        notes: [
          ['Attack the bishop.', 'Tấn công Tượng.', 'It has no good square to hide.', 'Nó không có ô tốt để trốn.'],
          ['Take it.', 'Ăn nó.', 'Two bishops against bishop and knight: a long-term asset.', 'Cặp Tượng đấu với Tượng và Mã: lợi thế lâu dài.'],
          ['Support e4.', 'Hỗ trợ e4.', 'The queen also looks at g6.', 'Hậu cũng nhìn về g6.'],
          ['Put the rook behind the centre pawn.', 'Đặt Xe sau Tốt trung tâm.', 'If Black opens the d-file, you are there first.', 'Nếu Đen mở cột d, bạn đã có mặt trước.'],
        ],
      },
      {
        game: 'vj7xt7WX',
        at: '18w',
        scene: ['The queenside is open. Use the bishops from far away.', 'Cánh Hậu đã mở. Hãy dùng cặp Tượng từ xa.'],
        notes: [
          ['Hit the rook with tempo.', 'Đánh Xe để lời nhịp.', 'Black has to say where the rook goes.', 'Đen phải quyết định Xe đi đâu.'],
          ['Return with the job done.', 'Xong việc thì quay về.', 'The rook stands worse on c7 than on c8.', 'Xe ở c7 đứng tệ hơn ở c8.'],
          ['Take the long diagonal.', 'Chiếm đường chéo dài.', 'Pawn c6 is now under fire.', 'Tốt c6 giờ nằm trong tầm ngắm.'],
          ['Go to the edge, towards c5.', 'Ra biên, hướng về c5.', 'The knight stops ...c5 from being free.', 'Mã khiến ...c5 không còn miễn phí.'],
          ['Open the game for the bishops.', 'Mở thế cho cặp Tượng.', 'This is what the bishop pair was waiting for.', 'Đây chính là điều cặp Tượng chờ đợi.'],
          ['Take the loose pawn.', 'Ăn Tốt lỏng lẻo.', 'Knight c5 and bishop d6 are in line, too.', 'Mã c5 và Tượng d6 cũng nằm trên một đường.'],
          ['Take back and count.', 'Ăn lại rồi đếm quân.', 'White comes out a pawn up with the better pieces.', 'Trắng hơn một Tốt và quân đứng tốt hơn.'],
        ],
      },
    ],
    practice: [
      {
        game: 'wDDEy97W',
        at: '12b',
        scene: ['White has the two bishops. Finish development and free yourself in the centre.', 'Trắng có cặp Tượng. Hãy ra hết quân rồi tự giải phóng ở trung tâm.'],
        notes: [
          ['Connect the rooks and support the break.', 'Nối hai Xe và hỗ trợ nước đột phá.', 'On c7 the queen supports ...e5.', 'Ở c7, Hậu hỗ trợ ...e5.'],
          ['Give your bishop a permanent home.', 'Cho Tượng một chỗ đứng vĩnh viễn.', 'Nothing can chase the bishop from b4 now.', 'Giờ không gì đuổi được Tượng khỏi b4.'],
          ['Bring the rook to the centre.', 'Đưa Xe vào trung tâm.', 'It stands opposite rook d1, so d4 needs care now.', 'Nó đối diện Xe d1, nên Trắng phải để ý d4.'],
          ['Improve the knight and clear the d-file.', 'Cải thiện Mã và dọn cột d.', 'Rook d8 now attacks d4.', 'Xe d8 giờ đánh vào d4.'],
          ['Break.', 'Đột phá.', 'd4 is pressed twice, and the position opens on your terms.', 'd4 bị ép từ hai phía, và thế cờ mở theo ý bạn.'],
        ],
      },
    ],
    takeaway: ['White has space and often the bishops. Black must get in ...c5 or ...e5 with pieces ready behind it.', 'Trắng có không gian và thường có cặp Tượng. Đen phải đi được ...c5 hoặc ...e5 khi quân đã sẵn sàng.'],
  },
  {
    id: 'caro-kann',
    section: 'queens-pawn',
    title: ['Caro-Kann formation', 'Cấu trúc Caro-Kann'],
    from: ['Caro-Kann, Classical; French Rubinstein; Scandinavian', 'Caro-Kann cổ điển; Pháp Rubinstein; Scandinavia'],
    white: 'a2 b2 c2 d4 f2 g2 h2',
    black: 'a7 b7 c6 e6 f7 g7 h7',
    plans: {
      white: {
        arrows: ['d4d5', 'c2c4', 'f3e5'],
        keys: ['e5', 'd5'],
        points: [
          ['Take space with c4 and look for d5.', 'Chiếm không gian bằng c4 và tìm cơ hội d5.'],
          ['A knight on e5 ties Black down.', 'Mã ở e5 trói chân Đen.'],
          ['In endings the queenside majority makes a passed pawn.', 'Vào tàn cuộc, đa số Tốt cánh Hậu tạo ra Tốt thông.'],
        ],
      },
      black: {
        arrows: ['c6c5', 'b7b5', 'f6d5'],
        keys: ['d5', 'd4'],
        points: [
          ['Hit d4 with ...c5 when development is complete.', 'Đánh d4 bằng ...c5 khi đã ra hết quân.'],
          ['Or keep d5 for the pieces with ...b5.', 'Hoặc dùng ...b5 để giữ ô d5 cho quân mình.'],
          ['Trade pieces: the position is solid and White’s d4 can become weak.', 'Đổi quân: thế cờ chắc chắn và d4 của Trắng có thể thành yếu.'],
        ],
      },
    },
    trades: ['Black has less space and likes trades. White should keep pieces while attacking and trade when the majority can run.', 'Đen ít không gian nên thích đổi quân. Trắng giữ quân khi đang tấn công, và đổi khi đa số Tốt chạy được.'],
    mistake: ['White pushes d5 or c5 too early and hands Black the square d5.', 'Trắng đẩy d5 hoặc c5 quá sớm và tặng ô d5 cho Đen.'],
    model: [
      {
        game: 'epayyMAS',
        at: '16w',
        scene: ['White has more space. The knight looks for its best square.', 'Trắng có nhiều không gian hơn. Mã tìm ô tốt nhất.'],
        notes: [
          ['Jump into the outpost.', 'Nhảy vào tiền đồn.', 'The knight ties Black to f7 and stops ...e5.', 'Mã buộc Đen phải giữ f7 và ngăn ...e5.'],
          ['Leave the rook’s file and keep an eye on the centre.', 'Rời cột có Xe Đen và vẫn để mắt tới trung tâm.', 'The queen also supports the knight, and the king can castle next.', 'Hậu cũng đỡ cho Mã e5, và Vua sắp nhập thành.'],
          ['Bring the king to safety.', 'Đưa Vua vào nơi an toàn.', 'Both rooks can join now.', 'Giờ cả hai Xe đều tham chiến được.'],
          ['Take back towards the b-file.', 'Ăn lại để mở cột b.', 'c3 supports d4, and a rook will come to b1 against b7.', 'c3 đỡ d4, và Xe sẽ sang b1 ép b7.'],
        ],
      },
      {
        game: 'epayyMAS',
        at: '29w',
        scene: ['Ten moves on, the pressure on b7 and the back rank decides.', 'Khoảng mười nước sau, sức ép ở b7 và hàng cuối quyết định ván cờ.'],
        notes: [
          ['Threaten to push the knight away.', 'Dọa đẩy Mã đi.', 'Knight b6 is the piece that holds everything.', 'Mã b6 là quân đang giữ tất cả.'],
          ['Take back and own the file.', 'Ăn lại và làm chủ cột.', 'The rook reaches the open d-file first.', 'Xe chiếm cột d mở trước.'],
          ['Take b7: count the checks.', 'Ăn b7: hãy đếm các nước chiếu.', 'If the queen takes, rook d8 falls with check.', 'Nếu Hậu ăn lại thì Xe d8 mất kèm chiếu.'],
          ['Take the rook.', 'Ăn Xe.', 'You have only a rook for the queen, but the king is caught.', 'Bạn có Xe đổi lấy Hậu, nhưng Vua Đen bị mắc lưới.'],
          ['Threaten mate on h8.', 'Dọa chiếu hết ở h8.', 'Knight and rook cover the whole corner. Black must give the queen back.', 'Mã và Xe khống chế cả góc bàn. Đen buộc phải trả Hậu.'],
          ['Take the queen.', 'Ăn Hậu.', 'The tactics are over: a knight ending with an extra pawn.', 'Đòn chiến thuật kết thúc: tàn cuộc Mã, Trắng hơn một Tốt.'],
          ['Run with the majority.', 'Cho đa số Tốt chạy.', 'The queenside pawns are the structure’s last word.', 'Tốt cánh Hậu là lời kết của cấu trúc này.'],
        ],
      },
    ],
    practice: [
      {
        game: 'eiDhwDZd',
        at: '15b',
        scene: ['White castled long and wants to attack. Take the sting out.', 'Trắng nhập thành dài và muốn tấn công. Hãy bẻ gãy ý định đó.'],
        notes: [
          ['Centralise the queen.', 'Đưa Hậu ra trung tâm.', 'On d5 it hits a2 and g2 and blocks d4–d5.', 'Ở d5 nó nhìn a2, g2 và chặn d4–d5.'],
          ['Offer the trade.', 'Mời đổi Hậu.', 'Without queens White’s attack does not exist.', 'Không còn Hậu thì đòn tấn công của Trắng cũng hết.'],
          ['Trade.', 'Đổi.', 'Now d4 is only a pawn to protect.', 'Giờ d4 chỉ còn là một Tốt phải giữ.'],
          ['Attack the centre pawn.', 'Đánh Tốt trung tâm.', 'The rook takes the half-open file.', 'Xe chiếm cột nửa mở.'],
          ['Prepare to open the c-file.', 'Chuẩn bị mở cột c.', 'The white king stands on that side.', 'Vua Trắng đang ở cánh đó.'],
          ['Undermine c4.', 'Đánh vào chân c4.', 'If c4 goes, d5 belongs to your knight.', 'Mất c4 thì ô d5 thuộc về Mã của bạn.'],
        ],
      },
    ],
    takeaway: ['White: space, e5, then the majority. Black: trades, ...c5 or ...b5, and the square d5.', 'Trắng: không gian, ô e5, rồi đa số Tốt. Đen: đổi quân, ...c5 hoặc ...b5, và ô d5.'],
  },
  {
    id: 'grunfeld-centre',
    section: 'queens-pawn',
    title: ['Grünfeld centre', 'Trung tâm Grünfeld'],
    from: ['Grünfeld Defence, Exchange Variation', 'Phòng thủ Grünfeld, biến Đổi quân'],
    white: 'a2 c3 d4 e4 f2 g2 h2',
    black: 'a7 b7 c5 e7 f7 g6 h7',
    plans: {
      white: {
        arrows: ['d4d5', 'e4e5', 'h2h4'],
        keys: ['d5', 'e5'],
        points: [
          ['The big centre is only good if it moves: d5 makes a passed pawn.', 'Trung tâm lớn chỉ tốt khi nó tiến được: d5 tạo Tốt thông.'],
          ['e5 shuts out the bishop on g7 and starts a kingside attack.', 'e5 nhốt Tượng g7 và mở đầu cuộc tấn công cánh Vua.'],
          ['Rooks go to b1, c1 or d1 behind the pawns.', 'Xe về b1, c1 hoặc d1 phía sau hàng Tốt.'],
        ],
      },
      black: {
        arrows: ['c5d4', 'b8c6', 'g7d4', 'f8d8'],
        keys: ['d4', 'c4'],
        points: [
          ['Everything aims at d4: ...c5, ...Nc6, bishop g7 and a rook on d8.', 'Tất cả nhắm vào d4: ...c5, ...Nc6, Tượng g7 và Xe d8.'],
          ['Use the queenside majority in the ending.', 'Vào tàn cuộc thì dùng đa số Tốt cánh Hậu.'],
          ['Provoke e5 or d5, then block the pawns with pieces.', 'Khiêu khích Trắng đi e5 hoặc d5 rồi dùng quân chặn lại.'],
        ],
      },
    },
    trades: ['Black likes trades: fewer pieces make the centre easier to attack.', 'Đen thích đổi quân: càng ít quân, trung tâm càng dễ bị đánh.'],
    mistake: ['White defends d4 with everything and never pushes. Then the centre is only a target.', 'Trắng dồn hết quân giữ d4 mà không bao giờ đẩy. Khi đó trung tâm chỉ còn là mục tiêu.'],
    model: [
      {
        game: 'THGyZCLB',
        at: '10b',
        scene: ['Carlsen attacks the centre until it has to move.', 'Carlsen đánh vào trung tâm cho đến khi nó phải tiến.'],
        notes: [
          ['Connect queen and bishop c4 on one file.', 'Đặt Hậu lên cùng cột với Tượng c4.', 'If the c-file opens, bishop c4 hangs.', 'Nếu cột c mở, Tượng c4 sẽ bị treo.'],
          ['Bring the rook opposite the queen.', 'Đưa Xe đối diện với Hậu.', 'd4 is attacked once more.', 'd4 bị đánh thêm một lần nữa.'],
          ['Block the bishop and offer a trade.', 'Chặn Tượng và mời đổi.', 'White’s dark-squared bishop was a defender of d4.', 'Tượng ô đen của Trắng vốn là quân giữ d4.'],
          ['Take back with the knight.', 'Ăn lại bằng Mã.', 'The knight gains time on bishop c4.', 'Mã lời một nhịp nhờ đánh Tượng c4.'],
          ['Move towards the king.', 'Tiến về phía Vua.', 'Queen c7 now looks at h2 as well.', 'Hậu c7 giờ cũng nhìn vào h2.'],
          ['Come closer with the queen.', 'Đưa Hậu tới gần.', 'Pawn e4 and the kingside are both under pressure.', 'Tốt e4 và cánh Vua cùng chịu áp lực.'],
          ['Step back and hit e4.', 'Lùi lại và đánh e4.', 'White has to push, exactly what you wanted.', 'Trắng buộc phải đẩy, đúng điều bạn muốn.'],
          ['Take the square the push left behind.', 'Chiếm ô mà nước đẩy bỏ lại.', 'The knight on d5 stops the centre for good and hits c3.', 'Mã ở d5 chặn đứng trung tâm và đánh c3.'],
        ],
      },
    ],
    practice: [
      {
        game: 'Eni0pLzB',
        at: '10w',
        scene: ['Now hold the centre with White and choose the right moment to change it.', 'Giờ cầm Trắng, giữ trung tâm và chọn đúng lúc để biến đổi nó.'],
        notes: [
          ['Protect the centre and develop.', 'Giữ trung tâm và ra quân.', 'The bishop also looks at c5.', 'Tượng cũng nhìn vào c5.'],
          ['Your bishop is attacked. Keep it, and keep e4 protected.', 'Tượng của bạn bị tấn công. Giữ nó, và giữ luôn e4.', 'On d3 it supports e4, and knight a5 stands on the edge.', 'Ở d3 nó đỡ e4, còn Mã a5 đứng ngoài biên.'],
          ['Put the rook behind the c-pawn.', 'Đặt Xe sau Tốt c.', 'The c-file will matter as soon as something is traded.', 'Cột c sẽ quan trọng ngay khi có đổi quân.'],
          ['Black hits the centre with ...e5. Answer with a capture.', 'Đen đánh trung tâm bằng ...e5. Hãy đáp bằng nước ăn.', 'You win a pawn for the moment, and Black has to spend time on it.', 'Bạn tạm hơn một Tốt, và Đen phải mất thời gian đòi lại.'],
          ['Take d5 away from Black.', 'Lấy mất ô d5 của Đen.', 'The doubled pawn becomes a useful one.', 'Tốt chồng trở thành Tốt có ích.'],
          ['Take back with the bishop.', 'Ăn lại bằng Tượng.', 'The bishop attacks rook f8, so you gain a tempo.', 'Tượng đánh Xe f8, nên bạn lời một nhịp.'],
        ],
      },
    ],
    takeaway: ['The centre must either advance or be defended for ever. Black’s whole opening asks that question.', 'Trung tâm hoặc phải tiến, hoặc phải giữ mãi. Cả khai cuộc của Đen chỉ xoay quanh câu hỏi đó.'],
  },
];
