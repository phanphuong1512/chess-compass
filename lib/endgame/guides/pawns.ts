import type { Script } from '@/lib/lessons/guided';

/** King and pawn endings. */
export const PAWN_GUIDES: Record<string, Script> = {
  'king-sixth-rank': {
    rows: [
      ['Kd6', 'Kd8', 'Step aside, but keep e7 under control.', 'Bước sang bên nhưng vẫn giữ e7.', 'Black faces you to stop your king from going further.', 'Đen đứng đối mặt để không cho bạn tiến.'],
      ['e6', 'Ke8', 'Push without giving check.', 'Đẩy Tốt mà không chiếu.', 'A pawn that reaches the sixth rank without check wins when your king is beside it.', 'Tốt lên hàng 6 mà không chiếu, có Vua bên cạnh, là thắng.'],
      ['e7', 'Kf7', 'Take d8 and f8 away: Black must step out.', 'Chiếm d8, f8: Đen buộc phải bước ra.', 'The only move is to leave the pawn’s path.', 'Nước duy nhất là rời khỏi đường của Tốt.'],
      ['Kd7', '', 'Cover the queening square.', 'Giữ ô phong cấp.', 'e8=Q cannot be stopped.', 'Không gì cản được e8=Q.'],
    ],
    takeaway: ['King on the sixth in front of or beside the pawn: always won, except with a rook pawn.', 'Vua ở hàng 6, trước hoặc cạnh Tốt: luôn thắng, trừ Tốt biên.'],
  },
  'key-squares': {
    rows: [
      ['Ke4', 'Ke6', 'Reach a key square (d4, e4, f4) before pushing.', 'Chiếm một ô then chốt (d4, e4, f4) trước khi đẩy Tốt.', 'Black takes the opposition: the kings face each other and it is your move.', 'Đen giành thế đối Vua: hai Vua đối mặt và tới lượt bạn.'],
      ['e3', 'Kd6', 'Pass the move with the pawn. This is why it stayed at home.', 'Dùng Tốt để nhường lượt. Vì thế nãy giờ mới chưa đẩy.', 'Now Black must give way.', 'Giờ Đen phải nhường đường.'],
      ['Kf5', 'Ke7', 'Go round the side he left.', 'Đi vòng qua phía Đen vừa bỏ trống.', 'This is called outflanking.', 'Kỹ thuật này gọi là đi vòng sườn.'],
      ['Ke5', 'Kd7', 'Face the king: now it is his move.', 'Đứng đối mặt: giờ tới lượt Đen.', 'Black gives way again.', 'Đen lại phải nhường.'],
      ['Kf6', '', 'Advance once more on the free side.', 'Tiến tiếp ở phía trống.', 'With the king on the sixth rank the pawn simply walks up.', 'Vua đã ở hàng 6, Tốt chỉ việc đi lên.'],
    ],
    takeaway: ['King in front, pawn behind, and save a pawn move to win the opposition.', 'Vua đi trước, Tốt đi sau, và để dành một nước Tốt để giành thế đối Vua.'],
  },
  'square-of-the-pawn': {
    rows: [
      ['Ke4', 'b5', 'Step inside the square b4–f4–f8–b8.', 'Bước vào hình vuông b4–f4–f8–b8.', 'The square shrinks with every push, so you must step in now.', 'Mỗi lần Tốt tiến, hình vuông nhỏ lại, nên phải vào ngay.'],
      ['Kd5', 'b6', 'Follow diagonally toward b8.', 'Đuổi theo đường chéo về phía b8.', 'A diagonal step covers a file and a rank at once.', 'Một bước chéo vừa qua cột vừa lên hàng.'],
      ['Kc6', 'b7', 'One more step.', 'Thêm một bước.', 'You are next to the pawn.', 'Bạn đã sát Tốt.'],
      ['Kxb7', '', 'Catch it.', 'Bắt được Tốt.', 'Draw.', 'Hòa.'],
    ],
    takeaway: ['If your king can step into the square on its move, it catches the pawn. No counting needed.', 'Tới lượt mình mà Vua bước được vào hình vuông thì bắt được Tốt. Không cần đếm.'],
  },
  'defend-king-pawn': {
    rows: [
      ['Ke4', 'Kd2', 'Take space in front of the pawn.', 'Chiếm chỗ trước mặt Tốt.', 'White’s king has to come round.', 'Vua Trắng phải đi vòng.'],
      ['Kd4', 'e3+', 'Face the white king: the opposition.', 'Đứng đối mặt Vua Trắng: thế đối Vua.', 'White cannot reach d3, e3 or f3 with the king, so the pawn has to move.', 'Vua Trắng không lên được nên phải đẩy Tốt.'],
      ['Ke4', 'Ke2', 'Stay directly in front.', 'Ở ngay phía trước.', 'Facing again, with White to move.', 'Lại đối mặt, và tới lượt Trắng.'],
      ['Ke5', 'Kd3', 'Go straight back, never sideways.', 'Lùi thẳng, đừng lùi chéo.', 'From e5 you can answer Kd3 with Kd5 and Kf3 with Kf5.', 'Từ e5, Kd3 thì Kd5, Kf3 thì Kf5.'],
      ['Kd5', 'e4+', 'Answer by facing the king.', 'Đáp lại bằng cách đối mặt.', 'White makes no progress without pushing.', 'Không đẩy Tốt thì Trắng không tiến được.'],
      ['Ke5', '', 'In front of the pawn again.', 'Lại đứng trước Tốt.', 'Repeat to the last rank: straight back, then face the king. It ends in stalemate.', 'Cứ thế lùi tới hàng cuối: lùi thẳng, rồi đối mặt. Kết cục là hòa pat.'],
    ],
    takeaway: ['Straight back in front of the pawn, then face the king when it comes up beside the pawn.', 'Lùi thẳng trước Tốt, rồi đứng đối mặt khi Vua đối phương lên cạnh Tốt.'],
  },
  'rook-pawn-corner': {
    rows: [
      ['Kg7', 'h4', 'Stay near the corner.', 'Ở gần góc.', 'White needs your king out of h8, and has no way to do it.', 'Trắng cần đuổi Vua khỏi h8 nhưng không có cách nào.'],
      ['6k1/8/6K1/7P/8/8/8/8 b - - 0 1', 'White has tried everything: king on g6, pawn on h5.', 'Trắng đã thử hết cách: Vua g6, Tốt h5.'],
      ['Kh8', 'h6', 'Into the corner.', 'Vào góc.', 'A rook pawn has no other side to go around.', 'Tốt biên không có phía bên kia để đi vòng.'],
      ['Kg8', 'h7+', 'Use the free square.', 'Đi vào ô trống.', 'White pushes with check, the losing sign for the attacker.', 'Trắng phải đẩy kèm chiếu, dấu hiệu không thắng được.'],
      ['Kh8', 'Kh6', 'Corner again.', 'Lại vào góc.', 'Stalemate: draw.', 'Hòa pat.'],
    ],
    takeaway: ['King in front of a rook pawn: draw, whoever moves.', 'Vua đứng trước Tốt biên: hòa, bất kể ai đi.'],
  },
  'reti-manoeuvre': {
    rows: [
      ['Kg7', 'h4', 'Walk the diagonal: toward the h-pawn and toward c6 at the same time.', 'Đi đường chéo: vừa về phía Tốt h, vừa về phía c6.', 'You are still two steps outside the square, but Black has used one move.', 'Bạn vẫn ở ngoài hình vuông, nhưng Đen đã tốn một nước.'],
      ['Kf6', 'h3', 'Keep both threats alive.', 'Giữ cả hai mối đe dọa.', 'If Kb6, then Ke5! and you either catch the pawn or save yours.', 'Nếu Đen đi Kb6 thì Ke5! và bạn hoặc bắt được Tốt, hoặc cứu được Tốt mình.'],
      ['Ke6', 'h2', 'Black ran, so go and help your own pawn.', 'Đen chạy Tốt, vậy hãy về giúp Tốt mình.', 'd7 is one step away.', 'Chỉ còn một bước tới d7.'],
      ['c7', 'Kb7', 'Threaten to queen.', 'Dọa phong cấp.', 'Black has to stop it with the king.', 'Đen phải dùng Vua để chặn.'],
      ['Kd7', '', 'Support c8.', 'Đỡ ô c8.', 'Both sides queen: draw. The king did two jobs with the same moves.', 'Hai bên cùng phong cấp: hòa. Vua đã làm hai việc trong cùng những nước đi.'],
    ],
    takeaway: ['On a chessboard the diagonal is as short as the straight road, so choose the path with two goals.', 'Trên bàn cờ, đi chéo cũng ngắn như đi thẳng, vậy hãy chọn con đường có hai mục tiêu.'],
  },
  'outside-passed-pawn': {
    rows: [
      ['Kf2', 'Ka4', 'Leave the a-pawn as bait and go for f5.', 'Để Tốt a làm mồi, đi ăn f5.', 'Black must deal with the passed pawn.', 'Đen phải lo con Tốt thông.'],
      ['Kg3', 'Ka3', 'Keep walking.', 'Đi tiếp.', 'Black’s king goes the wrong way for the kingside.', 'Vua Đen đi ngược hướng với cánh Vua.'],
      ['Kf4', 'Kxa2', 'Attack f5.', 'Tấn công f5.', 'The bait is taken, far from everything.', 'Đen ăn mồi, ở rất xa.'],
      ['Kxf5', '', 'Win the pawn.', 'Ăn Tốt.', 'Your king leads the f-pawn while Black’s king is far away.', 'Vua dẫn đường cho Tốt f trong khi Vua Đen ở tận cánh bên kia.'],
    ],
    takeaway: ['The outside passed pawn is worth more as a decoy than as a queen.', 'Tốt thông ở xa có giá trị làm mồi nhử hơn là để phong cấp.'],
  },
  'protected-passed-pawn': {
    rows: [
      ['Kd2', 'Kd6', 'Bring the king up; c4 looks after itself.', 'Đưa Vua lên; c4 đã có Tốt b3 giữ.', 'Black can never leave the square of the c-pawn.', 'Đen không bao giờ được rời hình vuông của Tốt c.'],
      ['Kd3', 'Kc5', 'Closer.', 'Lại gần.', 'Black can only shuffle around c5.', 'Đen chỉ còn quanh quẩn ở c5.'],
      ['Ke4', 'Kd6', 'Go around the side.', 'Đi vòng qua bên.', 'Black has to give ground.', 'Đen phải nhường đất.'],
      ['Kd4', 'Kc6', 'Take the centre.', 'Chiếm trung tâm.', 'c5 comes with your king behind it.', 'Sắp đẩy c5 với Vua đỡ phía sau.'],
      ['c5', 'Kc7', 'Now push.', 'Giờ mới đẩy.', 'b4 has lost its defender.', 'b4 mất người bảo vệ.'],
      ['Kc4', 'Kc6', 'Attack b4.', 'Tấn công b4.', 'Black cannot defend it and stop c5.', 'Đen không thể vừa giữ b4 vừa chặn c5.'],
      ['Kxb4', '', 'Collect the pawn.', 'Ăn Tốt.', 'Two extra pawns.', 'Hơn hai Tốt.'],
    ],
    takeaway: ['A protected passed pawn is a leash on the enemy king. Use your own king elsewhere.', 'Tốt thông có bảo vệ là sợi xích buộc Vua đối phương. Hãy dùng Vua mình ở nơi khác.'],
  },
  'connected-passed-pawns': {
    rows: [
      ['c6', 'Kb6', 'Push one pawn: they protect each other in turns.', 'Đẩy một Tốt: hai con thay nhau bảo vệ.', 'Kxb5 is impossible because c7 would queen.', 'Vua Đen không ăn được b5 vì c7 sẽ phong cấp.'],
      ['Ka2', 'Kc7', 'The pawns hold on their own. Bring the king.', 'Hai Tốt tự giữ được. Đưa Vua lên.', 'Black can only go back and forth.', 'Đen chỉ đi qua đi lại.'],
      ['Ka3', 'Kb6', 'Closer.', 'Lại gần.', 'Nothing changes for Black.', 'Đen không làm gì được.'],
      ['Kb4', '', 'Join the pawns.', 'Hội quân với hai Tốt.', 'King and two pawns together break through easily.', 'Vua cùng hai Tốt chọc thủng dễ dàng.'],
    ],
    takeaway: ['One pawn forward, one behind: the king that takes the rear pawn lets the front one queen.', 'Một con trước, một con sau: ăn con sau là để con trước phong cấp.'],
  },
  'run-outside-the-square': {
    rows: [
      ['g6', 'Kd7', 'Draw the square g5–d5–d8–g8: the king on c8 is outside. Run!', 'Vẽ hình vuông g5–d5–d8–g8: Vua ở c8 nằm ngoài. Chạy!', 'Still outside the new square.', 'Vẫn nằm ngoài hình vuông mới.'],
      ['g7', 'Ke7', 'Again.', 'Tiếp tục.', 'One step short.', 'Đen thiếu một bước.'],
      ['g8=Q', '', 'Queen.', 'Phong Hậu.', 'Moving your own king first would have let Black step into the square.', 'Nếu đi Vua trước, Đen đã kịp bước vào hình vuông.'],
    ],
    takeaway: ['If the king is outside the square, do not waste a move: push.', 'Vua đối phương ở ngoài hình vuông thì đừng phí nước nào: đẩy.'],
  },
  'take-the-key-square': {
    rows: [
      ['Kf5', 'Ke7', 'Stand in front of your pawn and face the king.', 'Đứng trước Tốt mình và đối mặt Vua Đen.', 'Black has to choose a side.', 'Đen phải chọn một phía để nhường.'],
      ['Kg6', 'Ke6', 'Go round on the other side.', 'Đi vòng qua phía còn lại.', 'You are on the sixth rank, a key square.', 'Bạn đã ở hàng 6, một ô then chốt.'],
      ['f5+', 'Ke7', 'Now the pawn follows.', 'Giờ Tốt theo sau.', 'It gains ground with check.', 'Tốt tiến kèm chiếu.'],
      ['Kg7', '', 'Clear the road and guard f7 and f8.', 'Mở đường và giữ f7, f8.', 'The pawn walks home.', 'Tốt đi thẳng tới phong cấp.'],
    ],
    takeaway: ['Face, wait for the king to step aside, then go round the other way.', 'Đối mặt, chờ Vua đối phương tránh một bên, rồi đi vòng bên kia.'],
  },
  'opposition-to-the-key-square': {
    rows: [
      ['Kg5', 'Ke6', 'Key squares for the f3-pawn are e5, f5 and g5. Take the free one.', 'Ô then chốt của Tốt f3 là e5, f5, g5. Chiếm ô còn trống.', 'Black tries to come in front.', 'Đen cố về trước mặt.'],
      ['f4', 'Kf7', 'Use the pawn as a waiting move.', 'Dùng Tốt làm nước chờ.', 'Black has to give way.', 'Đen phải nhường đường.'],
      ['Kf5', 'Ke7', 'Face the king.', 'Đối mặt.', 'He steps aside once more.', 'Đen lại phải tránh sang bên.'],
      ['Kg6', '', 'Go round to the sixth rank.', 'Đi vòng lên hàng 6.', 'Won: king ahead of the pawn on the sixth.', 'Thắng: Vua đã ở hàng 6, trước Tốt.'],
    ],
    takeaway: ['A pawn move in reserve is worth gold: it hands the turn to the other side.', 'Một nước Tốt để dành quý như vàng: nó đẩy lượt đi sang đối phương.'],
  },
  'king-goes-first': {
    rows: [
      ['Ke5', 'Kd7', 'King first: face Black’s king.', 'Vua đi trước: đối mặt Vua Đen.', 'Pushing e5 would let Black block the pawn for good.', 'Nếu đẩy e5, Đen sẽ chặn Tốt vĩnh viễn.'],
      ['Kf6', 'Kd6', 'Go round.', 'Đi vòng.', 'Black attacks from the other side.', 'Đen áp sát từ phía kia.'],
      ['e5+', 'Kd7', 'Push with gain of time.', 'Đẩy Tốt kèm lợi nhịp.', 'The pawn is protected by the king.', 'Tốt đã có Vua giữ.'],
      ['Kf7', '', 'Cover e8, e7 and e6.', 'Giữ e8, e7 và e6.', 'The way is open.', 'Đường đã mở.'],
    ],
    takeaway: ['Never push a pawn past your king in king and pawn endings unless it simply runs.', 'Trong tàn cuộc Vua Tốt, đừng đẩy Tốt vượt Vua mình, trừ khi nó chạy một mạch.'],
  },
  'defend-with-the-opposition': {
    rows: [
      ['Ke7', 'Kd5', 'Stay straight in front of the white king.', 'Đứng thẳng trước Vua Trắng.', 'White tries to go round.', 'Trắng tìm cách đi vòng.'],
      ['Kd7', 'e5', 'Face the king again.', 'Lại đối mặt.', 'White has to push.', 'Trắng phải đẩy Tốt.'],
      ['Ke7', 'e6', 'In front of the pawn.', 'Về trước Tốt.', 'The critical moment comes now.', 'Sắp tới thời điểm quyết định.'],
      ['Ke8', 'Kd6', 'Straight back! Kd8 or Kf8 loses.', 'Lùi thẳng! Đi Kd8 hay Kf8 là thua.', 'From e8 you can face the king on either side.', 'Từ e8 bạn đối mặt được ở cả hai phía.'],
      ['Kd8', 'e7+', 'Face the king.', 'Đối mặt.', 'The pawn moves with check: the sign of a draw.', 'Tốt phải đẩy kèm chiếu: dấu hiệu hòa.'],
      ['Ke8', '', 'In front once more.', 'Lại đứng trước Tốt.', 'Ke6 is stalemate, anything else loses the pawn. Draw.', 'Ke6 là hòa pat, đi khác thì mất Tốt. Hòa.'],
    ],
    takeaway: ['On the last two ranks go straight back, then face the king. That single rule saves the ending.', 'Ở hai hàng cuối: lùi thẳng, rồi đối mặt. Chỉ một quy tắc đó cứu được cả ván.'],
  },
  'shoulder-the-king': {
    rows: [
      ['Kd4', 'Kf5', 'Go straight for the pawn.', 'Đi thẳng tới Tốt.', 'White’s king is one step too far away.', 'Vua Trắng xa hơn đúng một bước.'],
      ['Kxd3', '', 'Take it.', 'Ăn Tốt.', 'Draw.', 'Hòa.'],
    ],
    takeaway: ['When the enemy king is ahead of its pawn, attack the pawn from behind.', 'Khi Vua đối phương bỏ xa Tốt, hãy đánh Tốt từ phía sau.'],
  },
  'opposition-wins-a-pawn': {
    rows: [
      ['Kd4', 'Kd7', 'Face the king: d5 is protected and it is Black’s move.', 'Đối mặt: d5 đã được giữ và tới lượt Đen.', 'Black has to let you through on one side.', 'Đen phải mở cho bạn một phía.'],
      ['Kc5', 'Kc7', 'Go in and attack b5.', 'Xâm nhập, đánh b5.', 'b5 has no defender.', 'b5 không có ai giữ.'],
      ['Kxb5', '', 'Win the pawn.', 'Ăn Tốt.', 'Two connected extra pawns decide.', 'Hơn hai Tốt là quyết định.'],
    ],
    takeaway: ['Zugzwang is the main weapon in blocked pawn endings: find the square where the other side must move.', 'Zugzwang là vũ khí chính khi Tốt bị khóa: tìm ô khiến đối phương phải đi.'],
  },
  'push-past-the-king': {
    rows: [
      ['e5', 'g5', 'Count: you need four moves, Black needs five, and you go first.', 'Đếm: bạn cần bốn nước, Đen cần năm, và bạn đi trước.', 'Black has no time to come back with the king.', 'Đen không còn thời gian đưa Vua về.'],
      ['e6', 'g4', 'Run.', 'Chạy.', 'Do not get distracted by g4.', 'Đừng để ý tới Tốt g.'],
      ['e7', 'g3', 'Run.', 'Chạy.', 'One more.', 'Thêm một nước.'],
      ['e8=Q', '', 'Queen first.', 'Phong Hậu trước.', 'A queen against a pawn that is only on g3 wins.', 'Hậu chống Tốt mới tới g3 là thắng.'],
    ],
    takeaway: ['In a race, count moves to queen for both sides. Being first with the enemy pawn on the sixth or earlier wins.', 'Khi đua Tốt, đếm số nước phong cấp của hai bên. Phong trước khi Tốt đối phương mới ở hàng 6 hoặc thấp hơn là thắng.'],
  },
  'queen-with-check-race': {
    rows: [
      ['e6', 'Kb5', 'Count: you both need three moves, and you go first.', 'Đếm: hai bên đều cần ba nước, và bạn đi trước.', 'Black brings the king next to its pawn.', 'Đen đưa Vua về cạnh Tốt.'],
      ['e7', 'Kb4', 'Run.', 'Chạy.', 'Still ahead.', 'Vẫn đi trước.'],
      ['e8=Q', 'a3', 'Queen.', 'Phong Hậu.', 'Now stop the a-pawn.', 'Giờ chặn Tốt a.'],
      ['Qe3', 'a2', 'Head for the first rank.', 'Hướng về hàng 1.', 'The queen covers c1 and a3.', 'Hậu nhìn c1 và a3.'],
      ['Qc1', '', 'Guard a1.', 'Giữ a1.', 'The pawn is stopped and will be lost.', 'Tốt bị chặn đứng và sẽ mất.'],
    ],
    takeaway: ['Against a rook pawn, do not let it reach the seventh with the king beside it unless you control the corner first.', 'Với Tốt biên, phải kiểm soát ô góc trước khi nó kịp yên vị ở hàng 7 cùng Vua.'],
  },
  'back-into-the-square': {
    rows: [
      ['Kc8', 'h4', 'You are in the square of the h2-pawn only if you move now.', 'Phải đi ngay mới còn kịp vào hình vuông của Tốt h.', 'The pawn starts running.', 'Tốt bắt đầu chạy.'],
      ['Kd7', 'h5', 'Follow.', 'Đuổi theo.', 'Inside the square.', 'Đã ở trong hình vuông.'],
      ['Ke6', 'h6', 'Diagonal steps.', 'Đi chéo.', 'Still inside.', 'Vẫn ở trong.'],
      ['Kf6', 'h7', 'One more.', 'Thêm một bước.', 'You arrive in time.', 'Bạn tới kịp.'],
      ['Kg7', '', 'Catch it.', 'Bắt Tốt.', 'The h-pawn falls and your c-pawn is still there. White’s king must hurry to draw.', 'Tốt h mất, còn Tốt c của bạn vẫn sống. Giờ chính Trắng phải lo cầm hòa.'],
    ],
    takeaway: ['A runaway pawn comes before your own plans: first step into its square.', 'Tốt đang chạy quan trọng hơn kế hoạch của mình: vào hình vuông trước đã.'],
  },
  'race-to-queen': {
    rows: [
      ['f4', 'g6', 'You cannot catch the g-pawn, so count: you need four moves, White needs three, and you go first.', 'Không bắt được Tốt g nên hãy đếm: bạn cần bốn nước, Trắng cần ba, và bạn đi trước.', 'White queens one move ahead, which is not enough to stop you.', 'Trắng phong trước đúng một nước, chưa đủ để cản bạn.'],
      ['f3', 'g7', 'Run.', 'Chạy.', 'No time for king moves.', 'Không có thời gian đi Vua.'],
      ['f2', 'g8=Q', 'Run.', 'Chạy.', 'White queens first, but only by one move.', 'Trắng phong trước nhưng chỉ hơn một nước.'],
      ['f1=Q', '', 'Queen too.', 'Phong Hậu theo.', 'Queen against queen: draw.', 'Hậu chống Hậu: hòa.'],
    ],
    takeaway: ['When you cannot stop a pawn, stop trying and race.', 'Không chặn được thì đừng chặn nữa, hãy đua.'],
  },
  'outside-pawn-decides': {
    rows: [
      ['h4', 'Ke7', 'Use the pawn farthest from Black’s king.', 'Dùng con Tốt xa Vua Đen nhất.', 'The king has to leave e8 and e6.', 'Vua Đen phải rời khu vực e.'],
      ['h5', 'Kf7', 'Pull it further.', 'Kéo nó đi xa thêm.', 'Now the e-pawn is hardly guarded.', 'Tốt e gần như không ai canh.'],
      ['h6', 'Kg6', 'One more step.', 'Thêm một bước.', 'The king must take on h6 or stop there.', 'Vua Đen phải ra tận cột h.'],
      ['e6', 'a5', 'Switch to the other pawn.', 'Chuyển sang con Tốt kia.', 'The king is two files too far.', 'Vua Đen ở xa mất hai cột.'],
      ['e7', '', 'It cannot be stopped.', 'Không chặn được nữa.', 'e8=Q follows.', 'Nước sau là e8=Q.'],
    ],
    takeaway: ['Two passed pawns three files apart beat a lone king without any help.', 'Hai Tốt thông cách nhau ba cột tự thắng được một Vua.'],
  },
};
