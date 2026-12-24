import type { Script } from '@/lib/lessons/guided';

/** Bishop and knight endings, rook against minor piece, queen against rook. */
export const MINOR_GUIDES: Record<string, Script> = {
  'wrong-bishop': {
    rows: [
      ['Kh8', 'Kg5', 'Get to the corner the pawn queens on.', 'Về đúng góc mà Tốt sẽ phong cấp.', 'h8 is dark, the bishop is light: it can never check you there.', 'h8 là ô đen, Tượng Trắng đi ô trắng: không bao giờ chiếu được bạn ở đó.'],
      ['Kg7', 'h6+', 'Shuffle between h8 and the squares beside it.', 'Đi qua lại giữa h8 và các ô bên cạnh.', 'White cannot keep you out without giving stalemate.', 'Trắng không thể đuổi bạn ra mà không gây hòa pat.'],
      ['Kh8', 'Kg6', 'Back to the corner.', 'Quay về góc.', 'White has done everything possible and made no progress.', 'Trắng đã làm hết cách mà không tiến được.'],
      ['Kg8', 'Bc4+', 'Use the free square.', 'Đi vào ô trống.', 'The check only sends you where you want to go.', 'Nước chiếu chỉ đưa bạn về đúng chỗ muốn về.'],
      ['Kh8', '', 'Corner again.', 'Lại về góc.', 'You have no legal move left: White must let go or it is stalemate. Draw.', 'Bạn không còn nước đi: Trắng phải nới ra, nếu không là hòa pat. Hòa.'],
    ],
    takeaway: ['Rook pawn and a bishop that does not control the queening corner: run to that corner, even at the cost of other pawns.', 'Tốt biên cộng Tượng khác màu ô phong cấp: chạy về góc đó, dù phải bỏ các Tốt khác.'],
  },
  'bishop-takes-square-in-front': {
    rows: [
      ['Bc5', 'Bc7', 'The pawn wants e7. Control it with your bishop.', 'Tốt muốn tới e7. Dùng Tượng giữ ô đó.', 'The black king cannot use d6 any more either.', 'Vua Đen cũng không dùng được d6 nữa.'],
      ['Kf6', 'Bd8+', 'Bring the king next to the pawn.', 'Đưa Vua lên cạnh Tốt.', 'Black’s bishop fights for e7 with check.', 'Tượng Đen chiếu để giành ô e7.'],
      ['Be7', 'Ba5', 'Offer the bishops: a trade wins for you.', 'Mời đổi Tượng: đổi là bạn thắng.', 'Black has to leave the d8–h4 diagonal.', 'Đen phải rời đường chéo d8–h4.'],
      ['Ba3', 'Be1', 'Step back and clear e7 for the pawn.', 'Lùi lại, nhường e7 cho Tốt.', 'Your bishop still controls e7 from far away.', 'Tượng vẫn giữ e7 từ xa.'],
      ['Kf7', 'Bh4', 'Second guard on e7.', 'Thêm Vua giữ e7.', 'Black’s bishop covers e7 from the other side.', 'Tượng Đen canh e7 từ phía bên kia.'],
      ['Be7', 'Bxe7', 'Offer the trade on the critical square.', 'Mời đổi ngay trên ô then chốt.', 'If the bishop leaves, the way is free as well.', 'Nếu Tượng Đen bỏ đi thì đường cũng thông.'],
      ['Kxe7', '', 'Take back and escort the pawn.', 'Ăn lại rồi hộ tống Tốt.', 'The black king is too far: Kf7 and the pawn queens.', 'Vua Đen quá xa: đi Kf7 là Tốt phong cấp.'],
    ],
    takeaway: ['Same-coloured bishops: win the square in front of the pawn by offering a trade there.', 'Tượng cùng màu: giành ô trước mặt Tốt bằng cách mời đổi ngay tại đó.'],
  },
  'bishop-checks-to-long-diagonal': {
    rows: [
      ['Be7+', 'Kc4', 'Attack b4 with check.', 'Chiếu và đánh vào b4 cùng lúc.', 'The king moved, and the bishop now hits the pawn.', 'Vua phải đi, còn Tượng đã nhắm vào Tốt.'],
      ['Bxb4', '', 'Give the bishop for the last pawn.', 'Thí Tượng lấy con Tốt cuối cùng.', 'King and bishop cannot mate: draw. Material does not matter when no pawn is left.', 'Vua và Tượng không chiếu hết được: hòa. Hết Tốt thì hơn quân cũng vô ích.'],
    ],
    takeaway: ['One pawn left on the board? Your last piece is worth exactly that pawn.', 'Đối phương chỉ còn một Tốt? Quân cuối cùng của bạn đáng giá đúng con Tốt đó.'],
  },
  'king-in-front-same-bishops': {
    rows: [
      ['Kd7', 'f7', 'Walk toward the square in front of the pawn.', 'Đi về ô trước mặt Tốt.', 'White hurries the pawn before you block it.', 'Trắng vội đẩy Tốt trước khi bị chặn.'],
      ['Ke7', 'f8=Q+', 'Attack the pawn and cover f8.', 'Đánh Tốt và giữ f8.', 'The pawn is lost on f7 or f8.', 'Tốt mất ở f7 hoặc f8.'],
      ['Kxf8', '', 'Take it: draw.', 'Ăn: hòa.', 'Bishop and king cannot mate.', 'Vua và Tượng không chiếu hết được.'],
    ],
    takeaway: ['First ask whether your king reaches the front of the pawn. If it does, you need no bishop moves.', 'Trước hết hãy hỏi Vua mình có tới trước Tốt kịp không. Nếu kịp thì không cần đi Tượng.'],
  },
  'opposite-bishops': {
    rows: [
      ['Be2', 'd4', 'Keep the king on d3, a light square, and let the bishop wait.', 'Giữ Vua ở d3, ô trắng, và để Tượng đi chờ.', 'The pawn is on a dark square now and must pass the light square d3.', 'Tốt đã vào ô đen và phải đi qua ô trắng d3.'],
      ['Bf3', 'Kf5', 'Take light squares: keep the black king out of e4.', 'Chiếm ô trắng: không cho Vua Đen vào e4.', 'Black’s bishop only works on dark squares, so it cannot fight for d3 or e4.', 'Tượng Đen chỉ đi ô đen nên không giành được d3 hay e4.'],
      ['Bg2', '', 'Wait on the same diagonal.', 'Đi chờ trên cùng đường chéo.', 'Bishop back and forth, king on d3. Black has no way through: that is a fortress.', 'Tượng đi qua đi lại, Vua đứng d3. Đen không có đường vào: đó là pháo đài.'],
    ],
    takeaway: ['Put king and bishop on squares of your bishop’s colour in front of the pawn, then just wait.', 'Đặt Vua và Tượng ở các ô cùng màu Tượng mình, ngay trước Tốt, rồi chỉ việc chờ.'],
  },
  'opposite-bishops-right-pawn': {
    rows: [
      ['c6', 'Kd6', 'Push the pawn that is far from the black king.', 'Đẩy con Tốt ở xa Vua Đen.', 'The king has to come, and the f-pawn is freed.', 'Vua Đen phải chạy sang, Tốt f được tự do.'],
      ['Bg2', 'Bf6', 'Protect c6 from behind.', 'Giữ c6 từ phía sau.', 'Black’s bishop takes c7 or d8 into view and is tied to the c-pawn.', 'Tượng Đen phải canh đường của Tốt c và bị trói.'],
      ['Ka4', 'Bd8', 'Your king is the extra piece: march to b7.', 'Vua là quân thừa của bạn: tiến về b7.', 'Black’s king guards one side, the bishop the other. Nobody stops your king.', 'Vua Đen lo một bên, Tượng lo bên kia. Không ai cản Vua Trắng.'],
      ['Kb5', '', 'Continue toward b7.', 'Tiếp tục tới b7.', 'When the king supports c7, the bishop is lost for the pawn and the f-pawn decides.', 'Khi Vua đỡ được c7, Đen mất Tượng vì Tốt đó và Tốt f quyết định ván cờ.'],
    ],
    takeaway: ['Two files or more between the pawns: king ties down one, you walk to the other.', 'Hai Tốt cách nhau từ hai cột trở lên: Đen kẹt giữ một con, bạn đi về phía con kia.'],
  },
  'opposite-bishops-far-pawn': {
    rows: [
      ['a4', 'Bb4', 'Push the far pawn first: it stretches the bishop.', 'Đẩy con Tốt xa trước để kéo giãn Tượng.', 'The bishop must watch a5 from now on.', 'Từ giờ Tượng phải canh a5.'],
      ['e5', 'Be1', 'Fix the king in front of the other pawn.', 'Ghim Vua Đen trước con Tốt kia.', 'The black king may not leave e7 and e6.', 'Vua Đen không được rời khu vực e7, e6.'],
      ['Bf3', 'Bd2', 'Improve the bishop while Black can only wait.', 'Cải thiện Tượng trong lúc Đen chỉ biết chờ.', 'Every light square near the a-pawn is yours.', 'Mọi ô trắng quanh Tốt a đều là của bạn.'],
      ['Ke4', '', 'Send the king to the a-pawn.', 'Đưa Vua sang với Tốt a.', 'The king walks d5–c6–b6. Black’s king cannot follow because of e6.', 'Vua đi d5–c6–b6. Vua Đen không theo được vì còn e6.'],
    ],
    takeaway: ['Tie the king to one pawn and the bishop to the other, then walk your king to the bishop’s side.', 'Trói Vua vào một Tốt, trói Tượng vào Tốt kia, rồi đưa Vua mình sang phía Tượng canh.'],
  },
  'opposite-bishops-king-supports': {
    rows: [
      ['Kg6', 'Bh4', 'Escort the f-pawn with the king.', 'Dùng Vua hộ tống Tốt f.', 'The bishop leaves the attack but keeps f6 in view.', 'Tượng tránh đòn nhưng vẫn canh f6.'],
      ['f6', 'Bg3', 'Advance under the king’s cover.', 'Tiến Tốt dưới sự che chở của Vua.', 'Black must give up the dark square f6.', 'Đen phải nhường ô đen f6.'],
      ['f7', 'Bd6', 'Reach a light square: the bishop cannot touch it.', 'Tới ô trắng: Tượng Đen không đụng được.', 'Black can only sit on f8.', 'Đen chỉ còn cách ngồi canh f8.'],
      ['Bb3', 'Bf8', 'Protect d5 so that Black’s king has nothing to take.', 'Giữ d5 để Vua Đen không có gì ăn.', 'The bishop is stuck on f8, the king is stuck near the d-pawn.', 'Tượng kẹt ở f8, Vua kẹt gần Tốt d.'],
      ['Kh7', '', 'Go after the bishop: Kg8 comes next.', 'Đuổi Tượng: nước sau là Kg8.', 'When the bishop leaves f8, the pawn queens.', 'Tượng rời f8 là Tốt phong cấp.'],
    ],
    takeaway: ['Push the pawn onto squares of your own bishop’s colour, where the enemy bishop cannot attack it.', 'Đẩy Tốt tới ô cùng màu Tượng mình, nơi Tượng đối phương không đánh tới.'],
  },
  'opposite-bishops-attack-from-behind': {
    rows: [
      ['Be1', 'g4', 'Attack g3 before the pawns settle.', 'Đánh g3 trước khi hai Tốt ổn định.', 'The pawn moves to a light square and leaves f4 behind.', 'Tốt lên ô trắng, bỏ lại f4 ở ô đen.'],
      ['Bd2', 'Kf5', 'Pin the king to f4: attack it from behind.', 'Đánh f4 từ phía sau, bắt Vua Trắng phải giữ.', 'If the king leaves, Bxf4. White cannot make progress.', 'Vua Trắng rời đi là mất f4. Trắng không tiến được.'],
      ['Ke7', '', 'Stand in front of the pawns.', 'Đứng chắn trước hai Tốt.', 'King in front, bishop behind: g5 is answered by keeping f4 under fire. Draw.', 'Vua phía trước, Tượng phía sau: Trắng không đẩy tiếp được mà không mất Tốt. Hòa.'],
    ],
    takeaway: ['Attack the pawn that stands on your bishop’s colour from behind, with your king in front.', 'Đánh từ sau con Tốt đứng ở ô cùng màu Tượng mình, còn Vua chắn phía trước.'],
  },
  'opposite-bishops-tie-down': {
    rows: [
      ['Bg3', 'e5', 'Attack the h-pawn at once.', 'Tấn công ngay Tốt h.', 'White gives it up and runs with the other pawn.', 'Trắng bỏ Tốt h và chạy bằng Tốt kia.'],
      ['Bxh4', 'Bg2+', 'Take it: one pawn is easy to stop.', 'Ăn: còn một Tốt thì dễ chặn.', 'A check cannot change the count.', 'Một nước chiếu không thay đổi được gì.'],
      ['Kd7', '', 'Go in front of the e-pawn.', 'Về đứng trước Tốt e.', 'e7 and d8 are dark squares, held by your king and bishop. Draw.', 'e7 và d8 là ô đen, có Vua và Tượng giữ. Hòa.'],
    ],
    takeaway: ['With split pawns, win one with the bishop while the king is near enough to stop the other.', 'Khi hai Tốt tách rời, dùng Tượng ăn một con trong khi Vua còn kịp chặn con kia.'],
  },
  'trap-the-knight': {
    rows: [
      ['Kg7', 'Kd5', 'The knight has two exits, f7 and g6. Cover both with one move.', 'Mã có hai lối ra, f7 và g6. Một nước giữ cả hai.', 'The knight is lost. Black goes for your bishop instead.', 'Mã đã chết. Đen quay sang đuổi Tượng của bạn.'],
      ['Kxh8', 'Ke4', 'Take the knight.', 'Ăn Mã.', 'Black attacks the bishop, but you still have the pawn.', 'Đen đánh Tượng, nhưng bạn còn Tốt.'],
      ['g5', 'Kxe3', 'Forget the bishop and run.', 'Bỏ Tượng, chạy Tốt.', 'The king went the wrong way.', 'Vua Đen đã đi sai hướng.'],
      ['g6', '', 'Two more moves to queen.', 'Còn hai nước nữa là phong cấp.', 'No black piece can catch the pawn.', 'Không quân Đen nào đuổi kịp Tốt.'],
    ],
    takeaway: ['A cornered knight has only two squares: one king move often covers both.', 'Mã ở góc chỉ có hai ô: một nước Vua thường giữ được cả hai.'],
  },
  'knight-chases-bishop-away': {
    rows: [
      ['Kc7', 'Bh3', 'Attack the bishop that stops the pawn.', 'Tấn công con Tượng đang chặn Tốt.', 'It stays on the c8–h3 diagonal but has to go far.', 'Nó vẫn ở đường chéo c8–h3 nhưng phải lùi xa.'],
      ['Kd6', 'Kg7', 'Come to d7 or e7: prepare to shut the diagonal.', 'Chuẩn bị khóa đường chéo tại d7.', 'Black’s king hurries over.', 'Vua Đen vội chạy tới.'],
      ['Ke7', 'Bf1', 'Keep the black king out.', 'Chặn Vua Đen lại.', 'The bishop alone cannot hold both d7 and c8.', 'Một mình Tượng không giữ nổi cả d7 và c8.'],
      ['c7', '', 'Push now.', 'Đẩy Tốt.', 'The bishop must return to h3 or a6, and your knight joins to close that diagonal.', 'Tượng phải về h3 hoặc a6, và Mã sẽ tới khóa đường chéo đó.'],
    ],
    takeaway: ['A bishop stops a pawn along one diagonal. Chase it, or block that diagonal.', 'Tượng chặn Tốt bằng một đường chéo. Hãy đuổi nó đi hoặc khóa đường chéo đó.'],
  },
  'knight-cuts-the-bishop': {
    rows: [
      ['Ne4', 'Kb6', 'The bishop needs d6 or f6 to reach e7. Cover both.', 'Tượng cần d6 hoặc f6 để tới e7. Giữ cả hai.', 'One knight move closes two doors.', 'Một nước Mã khóa hai cánh cửa.'],
      ['e7', 'Kc6', 'Advance.', 'Tiến Tốt.', 'The bishop has no way to e7 or d8 in time.', 'Tượng không kịp tới e7 hay d8.'],
      ['e8=Q+', '', 'Promote with check.', 'Phong cấp kèm chiếu.', 'Queen and knight against bishop is an easy win.', 'Hậu và Mã chống Tượng là thắng dễ.'],
    ],
    takeaway: ['Look for the squares the bishop must pass through, not for the bishop.', 'Đừng đuổi theo Tượng, hãy tìm những ô nó buộc phải đi qua.'],
  },
  'knight-returns-with-check': {
    rows: [
      ['Nc6+', 'Kc5', 'The knight is far away. Start home with check.', 'Mã đang ở xa. Quay về kèm nước chiếu.', 'White’s king steps up and attacks the knight.', 'Vua Trắng bước lên tấn công Mã.'],
      ['Nd8', 'f6', 'Go to d8: from there the knight covers f7.', 'Về d8: từ đó Mã giữ f7.', 'e7 looks natural but f6 would hit the knight and pass it.', 'e7 trông tự nhiên nhưng f6 sẽ đánh Mã và vượt qua.'],
      ['Nf7', '', 'Block the pawn.', 'Chặn ngay trước Tốt.', 'A knight in front of the pawn on a square the bishop cannot attack: draw.', 'Mã đứng chắn ở ô mà Tượng ô đen không đánh được: hòa.'],
    ],
    takeaway: ['The best blockade square is directly in front of the pawn, on the colour the bishop does not control.', 'Ô chặn tốt nhất là ngay trước Tốt và khác màu với Tượng đối phương.'],
  },
  'king-blocks-against-bishop': {
    rows: [
      ['Ke7', 'g6', 'Bring the king toward g7 and f8.', 'Đưa Vua về phía f8, g7.', 'The pawn moves before it is blocked.', 'Tốt chạy trước khi bị chặn.'],
      ['Nf6+', 'Ke5', 'Develop the knight with check.', 'Đưa Mã ra kèm chiếu.', 'White’s king comes closer, but onto a forking square.', 'Vua Trắng lại gần, nhưng rơi vào tầm đòn đôi.'],
      ['Ng4+', 'Kf5', 'Fork the king and the h2-bishop.', 'Đòn đôi vào Vua và Tượng h2.', 'The check wins the bishop.', 'Nước chiếu này ăn được Tượng.'],
      ['Nxh2', '', 'Take the bishop.', 'Ăn Tượng.', 'Your king stops the last pawn: draw.', 'Vua Đen chặn được Tốt cuối: hòa.'],
    ],
    takeaway: ['King in front of the pawn, knight looking for forks: the bishop has only one colour.', 'Vua chắn trước Tốt, Mã tìm đòn đôi: Tượng chỉ giữ được một màu ô.'],
  },
  'bishop-covers-square-in-front': {
    rows: [
      ['Be8', 'f7', 'Cover f7, the pawn’s next square.', 'Giữ f7, ô kế tiếp của Tốt.', 'White loses the pawn by pushing it, and otherwise cannot advance.', 'Đẩy là mất Tốt, mà không đẩy thì không tiến được.'],
      ['Bxf7', '', 'Take it: draw.', 'Ăn: hòa.', 'From e8 or anywhere on that diagonal the bishop does this job alone.', 'Từ e8 hay bất kỳ ô nào trên đường chéo đó, một mình Tượng làm được việc này.'],
    ],
    takeaway: ['Against a knight, choose the longer diagonal through a square in front of the pawn: the knight cannot cover all of it.', 'Trước Mã, hãy chọn đường chéo dài đi qua một ô trước mặt Tốt: Mã không khóa hết được.'],
  },
  'knight-escapes-the-corner': {
    rows: [
      ['Ng3+', 'Kf3', 'h1 is a grave. Leave with check.', 'h1 là mồ chôn. Thoát ra kèm chiếu.', 'The king attacks the knight again.', 'Vua Trắng lại tấn công Mã.'],
      ['Nf5', '', 'Jump toward the centre, where your king is.', 'Nhảy về trung tâm, nơi có Vua mình.', 'From f5 the knight covers d4 and is safe. The lone d-pawn cannot win.', 'Từ f5, Mã giữ d4 và an toàn. Một Tốt d không thắng nổi.'],
    ],
    takeaway: ['A knight in the corner first needs an exit with check; then bring it next to its king.', 'Mã ở góc trước hết cần lối ra kèm chiếu, rồi về đứng gần Vua mình.'],
  },
  'rook-vs-bishop': {
    rows: [
      ['Bc3', 'Rb1', 'Save the bishop and keep it next to the king.', 'Cứu Tượng, giữ nó ở cạnh Vua.', 'Your king is active, so White cannot make threats.', 'Vua Đen đang chủ động nên Trắng không dọa được gì.'],
      ['Bd2', 'Ra1', 'Stay on protected squares.', 'Đứng ở ô được bảo vệ.', 'Nothing changes: the rook cannot win a protected bishop.', 'Không có gì thay đổi: Xe không ăn được Tượng có Vua giữ.'],
      ['k7/4R3/1K6/8/5b2/8/8/8 b - - 0 1', 'If the king is ever pushed to the edge, run to a corner that is NOT your bishop’s colour. Here: dark bishop, light corner a8. White threatens Re8 mate.', 'Nếu Vua bị dồn ra biên, hãy chạy vào góc KHÁC màu với Tượng mình. Ở đây: Tượng ô đen, góc trắng a8. Trắng đang dọa Re8 chiếu hết.'],
      ['Bb8', 'Re8', 'Block on b8, next to your king.', 'Chắn ở b8, ngay cạnh Vua.', 'The bishop is pinned, the king has no square, and it is not check: stalemate!', 'Tượng bị ghim, Vua hết ô mà không bị chiếu: hòa pat!'],
    ],
    takeaway: ['Safe corner = the one your bishop does not control. In the other corner you get mated.', 'Góc an toàn là góc Tượng mình không kiểm soát. Vào góc kia sẽ bị chiếu hết.'],
  },
  'bishop-runs-from-the-rook': {
    rows: [
      ['Bd3', 'Rg3', 'Bring the bishop to your king, where it is protected.', 'Đưa Tượng về cạnh Vua để được bảo vệ.', 'White attacks it, but your king guards d3.', 'Trắng tấn công nhưng Vua Đen đang giữ d3.'],
      ['Be4', '', 'Or simply step away to the centre.', 'Hoặc lùi ra trung tâm.', 'Both kings are far from an edge, so there is no mating net. Draw.', 'Vua Đen không bị dồn ở biên nên không có lưới chiếu hết. Hòa.'],
    ],
    takeaway: ['Keep king and bishop together and off the edge.', 'Giữ Vua và Tượng ở gần nhau và tránh xa biên.'],
  },
  'rook-beats-a-trapped-king': {
    rows: [
      ['Rd1+', 'Ka2', 'Push the king toward the corner.', 'Đẩy Vua vào góc.', 'b2 and c2 are covered by your king.', 'b2 và c2 đã có Vua Trắng giữ.'],
      ['Kc2', 'Bf2', 'Shut the king in and threaten Ra1 mate.', 'Nhốt Vua lại và dọa Ra1 chiếu hết.', 'The bishop has to find a square from which it can block a check on the a-file.', 'Tượng phải tới ô có thể chắn các nước chiếu dọc cột a.'],
      ['Rf1', 'Bc5', 'Chase the bishop with tempo.', 'Vừa đuổi Tượng vừa được nhịp.', 'It has to keep both the a-file and its own safety.', 'Nó phải vừa giữ cột a vừa tự lo thân.'],
      ['Rf5', 'Bb4', 'Chase again: Ra5 is in the air.', 'Đuổi tiếp: đang dọa Ra5.', 'The bishop runs out of safe squares.', 'Tượng dần hết ô an toàn.'],
      ['Rf3', '', 'Take the third rank and close the last way out.', 'Chiếm hàng 3, khóa nốt lối thoát.', 'King boxed in, bishop overworked: mate or the bishop falls soon.', 'Vua bị nhốt, Tượng quá tải: sắp bị chiếu hết hoặc mất Tượng.'],
    ],
    takeaway: ['Rook against bishop wins only when the king is already boxed in on the edge: then every rook move should threaten mate and the bishop.', 'Xe chỉ thắng Tượng khi Vua đã bị nhốt ở biên: khi đó mỗi nước Xe phải vừa dọa chiếu hết vừa đuổi Tượng.'],
  },
  'knight-escapes-with-check': {
    rows: [
      ['Nc5+', 'Kc4', 'Leave the edge with check, toward your king.', 'Rời biên kèm chiếu, về phía Vua mình.', 'White’s king follows, but your king protects c5.', 'Vua Trắng đuổi theo, nhưng Vua Đen giữ c5.'],
      ['Ne4', '', 'Centralise the knight next to the king.', 'Đưa Mã ra trung tâm, gần Vua.', 'King and knight side by side in the centre hold easily against a rook.', 'Vua và Mã sát nhau ở trung tâm cầm hòa dễ dàng trước Xe.'],
    ],
    takeaway: ['Against a rook the knight must live next to its king.', 'Trước Xe, Mã phải sống cạnh Vua mình.'],
  },
  'knight-comes-home': {
    rows: [
      ['Ng5+', 'Kd4', 'The knight is far from the king. Start back with check.', 'Mã ở xa Vua. Quay về bằng nước chiếu.', 'White’s king tries to cut the two apart.', 'Vua Trắng tìm cách chia cắt hai quân.'],
      ['Nf3+', 'Kc4', 'Another check, one jump closer.', 'Chiếu tiếp, gần thêm một bước nhảy.', 'The knight is now protected in two moves.', 'Mã sắp được Vua bảo vệ.'],
      ['Ne1', '', 'Stand next to your king.', 'Đứng cạnh Vua.', 'Reunited: White cannot win the knight. Draw.', 'Đã đoàn tụ: Trắng không ăn được Mã. Hòa.'],
    ],
    takeaway: ['A separated knight loses, a knight beside its king draws. Use checks to get home.', 'Mã lạc Vua là thua, Mã cạnh Vua là hòa. Dùng nước chiếu để về nhà.'],
  },
  'pin-the-knight': {
    rows: [
      ['Re1', 'Ke7', 'Pin the knight to its king.', 'Ghim Mã vào Vua.', 'The knight cannot move and the king cannot reach it.', 'Mã không đi được, Vua cũng không tới giữ kịp.'],
      ['Rxe3+', '', 'Collect it.', 'Ăn Mã.', 'Rook against king wins.', 'Xe chống Vua là thắng.'],
    ],
    takeaway: ['Knight and king on one line: look for the pin before any check.', 'Mã và Vua cùng một đường thẳng: tìm nước ghim trước khi nghĩ tới chiếu.'],
  },
  'trap-the-knight-on-the-edge': {
    rows: [
      ['Rc2', 'Nc6', 'The knight can go to b5, c6 or c8. Your king covers b5: cover the other two.', 'Mã có thể tới b5, c6, c8. Vua Trắng giữ b5: giữ nốt hai ô kia.', 'Every square is covered, so the knight falls.', 'Ô nào cũng bị giữ nên Mã phải chết.'],
      ['Rxc6', '', 'Take it.', 'Ăn Mã.', 'The rest is king and rook against king.', 'Phần còn lại là Vua và Xe chống Vua.'],
    ],
    takeaway: ['List the knight’s squares, then find one move that covers them all.', 'Liệt kê các ô Mã tới được, rồi tìm một nước giữ hết chúng.'],
  },
  'queen-vs-rook': {
    rows: [
      ['1k6/1r6/2K5/Q7/8/8/8/8 w - - 0 1', 'After the king is driven to the edge you get this key position, studied by Philidor. If it were Black’s move, the rook would have to leave its king. So lose a move!', 'Khi Vua đã bị dồn ra biên, bạn đạt thế then chốt do Philidor phân tích. Nếu tới lượt Đen đi, Xe sẽ phải rời Vua. Vậy hãy làm mất một nhịp!'],
      ['Qe5+', 'Ka8', 'Start the triangle with check.', 'Bắt đầu đi vòng tam giác bằng nước chiếu.', 'The king has only corner squares.', 'Vua chỉ còn các ô ở góc.'],
      ['Qa1+', 'Kb8', 'Second side of the triangle.', 'Cạnh thứ hai của tam giác.', 'Back to b8.', 'Vua về lại b8.'],
      ['Qa5', 'Rb1', 'Return to a5: same position, but Black to move.', 'Quay về a5: vẫn thế cờ cũ nhưng tới lượt Đen.', 'Zugzwang. The rook must leave, and a queen with open lines finds a fork.', 'Zugzwang. Xe phải rời đi, và Hậu sẽ tìm được đòn đôi.'],
      ['Qd8+', 'Ka7', 'Check your way to the rook.', 'Chiếu dần về phía Xe.', 'Every check chooses a better square for the queen.', 'Mỗi nước chiếu đưa Hậu tới ô tốt hơn.'],
      ['Qd4+', 'Kb8', 'Centralise with check.', 'Ra trung tâm kèm chiếu.', 'd4 looks at both a7 and h8.', 'Từ d4, Hậu nhìn cả a7 lẫn h8.'],
      ['Qh8+', 'Ka7', 'One more, to reach the h7–b1 diagonal.', 'Thêm một nước để tới đường chéo h7–b1.', 'The king is forced to a7.', 'Vua bị ép về a7.'],
      ['Qh7+', 'Ka8', 'Fork: king on a7, rook on b1.', 'Đòn đôi: Vua a7 và Xe b1.', 'The rook cannot be saved.', 'Xe không cứu được nữa.'],
      ['Qxb1', '', 'Take the rook.', 'Ăn Xe.', 'Queen against king is won.', 'Hậu chống Vua là thắng.'],
    ],
    takeaway: ['Reach the Philidor position, lose a move with the triangle e5–a1–a5, then fork the rook with checks.', 'Đưa về thế Philidor, làm mất một nhịp bằng tam giác e5–a1–a5, rồi chiếu để bắt đôi Xe.'],
  },
  'rook-skewers-the-queen': {
    rows: [
      ['Rd1+', 'Kg2', 'King and queen share the first rank. Check through them.', 'Vua và Hậu Trắng cùng nằm trên hàng 1. Chiếu xiên qua.', 'White’s king cannot reach d1, so the rook is safe.', 'Vua Trắng không với tới d1 nên Xe an toàn.'],
      ['Rxh1', '', 'Take the queen.', 'Ăn Hậu.', 'White takes the rook back and only kings remain: draw.', 'Trắng ăn lại Xe, chỉ còn hai Vua: hòa.'],
    ],
    takeaway: ['When you are losing to a queen, look at every rook check: skewers and stalemates save games.', 'Khi đang thua Hậu, hãy xem mọi nước chiếu bằng Xe: đòn xiên và hòa pat cứu được nhiều ván.'],
  },
};
