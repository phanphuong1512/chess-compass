import type { Script } from '@/lib/lessons/guided';

/** Basic mates and piece-against-pawn endings. Every line was checked with the tablebase (scripts/endgame/verify.ts). */
export const PIECE_GUIDES: Record<string, Script> = {
  'queen-mate': {
    rows: [
      ['Qe3', 'Kd6', 'Shrink the king’s box: put the queen a knight’s move away from it.', 'Thu hẹp chiếc hộp nhốt Vua: đặt Hậu cách Vua Đen đúng một nước Mã.', 'From e3 the queen takes the whole e-file and third rank. No check needed: the box itself does the work.', 'Từ e3, Hậu chiếm trọn cột e và hàng 3. Không cần chiếu, chính chiếc hộp làm việc.'],
      ['Qe4', 'Kd7', 'The king went to d6. Copy its step and keep the knight’s-move distance.', 'Vua lùi về d6. Bắt chước bước đó, giữ khoảng cách nước Mã.', 'Each time the king steps back, the queen follows the same way and the box loses a rank.', 'Mỗi lần Vua lùi, Hậu theo đúng hướng đó và hộp mất thêm một hàng.'],
      ['Qe5', 'Kc8', 'Copy the king again.', 'Lại bắt chước Vua Đen.', 'The king has reached the last rank on its own. Now stop copying.', 'Vua Đen đã tự lùi xuống hàng cuối. Từ đây thôi bắt chước.'],
      ['Qe7', 'Kb8', 'Lock the king on the last rank.', 'Khóa Vua ở hàng cuối.', 'The queen owns the seventh rank, so the king can only shuffle between b8 and a8. Leave the queen here and walk your king up.', 'Hậu giữ cả hàng 7 nên Vua chỉ còn đi qua lại b8, a8. Để yên Hậu ở đây và đưa Vua lên.'],
      ['k7/4Q3/8/2K5/8/8/8/8 w - - 0 1', 'Your king has walked up to c5 while Black shuffled.', 'Vua Trắng đã đi lên c5 trong lúc Đen đi qua đi lại.'],
      ['Kb6', 'Kb8', 'Bring the king next to the corner, without stalemate.', 'Đưa Vua áp sát góc mà không gây hòa pat.', 'The king guards a7, b7 and c7. Note that Qc7 here would be stalemate: the king on a8 would have no move and no check.', 'Vua Trắng giữ a7, b7, c7. Lưu ý: đi Qc7 lúc này là hòa pat, vì Vua ở a8 hết nước mà không bị chiếu.'],
      ['Qb7#', '', 'Give mate with the queen protected by the king.', 'Chiếu hết bằng Hậu được Vua bảo vệ.', 'The queen stands right in front of the king and cannot be taken because your king protects it.', 'Hậu đứng sát mặt Vua Đen và không thể bị ăn vì có Vua Trắng bảo vệ.'],
    ],
    takeaway: ['Queen a knight’s move away until the king is on the edge, lock the edge, walk your king up, mate. Before every quiet move ask: does Black still have a move?', 'Hậu cách Vua một nước Mã cho tới khi Vua ra biên, khóa biên, đưa Vua mình lên, chiếu hết. Trước mỗi nước không chiếu hãy tự hỏi: Đen còn nước đi không?'],
  },
  'rook-mate': {
    rows: [
      ['Rh4', 'Kd5', 'Build a fence: cut the king off along a rank.', 'Dựng hàng rào: cắt Vua Đen theo một hàng ngang.', 'The black king can no longer cross the fourth rank. The rook stays far away on the h-file, where the king cannot attack it.', 'Vua Đen không qua được hàng 4 nữa. Xe đứng xa tận cột h nên Vua không tấn công được.'],
      ['8/8/4k3/7R/4K3/8/8/8 w - - 0 1', 'Your king has come up behind the fence. The kings now face each other with one rank between them.', 'Vua Trắng đã lên sau hàng rào. Hai Vua đang đối mặt, cách nhau đúng một hàng.'],
      ['Rh6+', 'Kd7', 'The kings face each other: check now to win a rank.', 'Hai Vua đối mặt: chiếu ngay để lấn một hàng.', 'Your king guards d5, e5 and f5, so the king has to go back. That is the whole engine of this mate.', 'Vua Trắng giữ d5, e5, f5 nên Vua Đen buộc phải lùi. Đó là động cơ của cả thế chiếu hết này.'],
      ['Ke5', 'Ke7', 'No facing kings, no check. Bring the king up instead.', 'Chưa đối mặt thì đừng chiếu. Đưa Vua lên.', 'Black stepped in front of your king by itself: the kings face each other again.', 'Đen tự bước vào trước mặt Vua Trắng: hai Vua lại đối mặt.'],
      ['Rh7+', 'Kd8', 'Facing kings again, so check.', 'Lại đối mặt, vậy thì chiếu.', 'The king is on the last rank. The rook keeps the seventh rank closed.', 'Vua Đen đã ở hàng cuối. Xe khóa chặt hàng 7.'],
      ['Kd6', 'Kc8', 'Face the king.', 'Đứng đối mặt Vua Đen.', 'Black runs from facing kings, because facing kings on the last rank means mate.', 'Đen phải chạy khỏi thế đối mặt, vì đối mặt ở hàng cuối là bị chiếu hết.'],
      ['Kc6', 'Kb8', 'Follow the king to the corner.', 'Bám theo Vua về góc.', 'The king runs toward the corner and will soon have nowhere to run.', 'Vua Đen chạy về góc và sắp hết chỗ chạy.'],
      ['Kb6', 'Ka8', 'Follow once more.', 'Bám theo lần nữa.', 'Your king covers a7 and b7. Only the last rank is left.', 'Vua Trắng giữ a7 và b7. Đen chỉ còn hàng cuối.'],
      ['Rh8#', '', 'Finish along the last rank.', 'Kết thúc trên hàng cuối.', 'Mate: the rook covers the eighth rank and your king takes the squares in front.', 'Chiếu hết: Xe giữ hàng 8, Vua Trắng giữ các ô phía trước.'],
    ],
    takeaway: ['Check only when the kings face each other. If it is your move and they do not, bring the king up or make a waiting move with the rook.', 'Chỉ chiếu khi hai Vua đối mặt. Nếu chưa, hãy đưa Vua lên hoặc đi một nước chờ bằng Xe.'],
  },
  'two-rooks-mate': {
    rows: [
      ['Ra5', 'Kd6', 'Take a rank away: the king must not cross the fifth.', 'Chiếm một hàng: không cho Vua Đen qua hàng 5.', 'One rook is the fence. The other one will give the checks.', 'Một Xe làm hàng rào, Xe kia sẽ chiếu.'],
      ['Rb6+', 'Kc7', 'Check on the next rank.', 'Chiếu ở hàng kế tiếp.', 'The king is pushed up a rank, but it now attacks the rook on b6.', 'Vua bị đẩy lên một hàng, nhưng nó đang tấn công Xe b6.'],
      ['Rh6', 'Kb7', 'Save the rook on the same rank, far from the king.', 'Cứu Xe trên cùng hàng, thật xa Vua.', 'The sixth rank is still closed. Switching sides costs nothing.', 'Hàng 6 vẫn bị khóa. Đổi bên không mất gì cả.'],
      ['Rg5', 'Kc7', 'The other rook goes to the far side too: on a7 it would just be taken.', 'Đưa cả Xe kia sang xa: chiếu ở a7 lúc này sẽ bị ăn.', 'Both rooks are now out of the king’s reach, on neighbouring files.', 'Hai Xe giờ đều ngoài tầm Vua, đứng ở hai cột cạnh nhau.'],
      ['Rg7+', 'Kd8', 'Climb the ladder: check on the seventh.', 'Leo thang: chiếu ở hàng 7.', 'The rook on h6 keeps the sixth rank, so the king has only the last rank.', 'Xe h6 giữ hàng 6 nên Vua chỉ còn hàng cuối.'],
      ['Rh8#', '', 'Last rung: mate.', 'Bậc thang cuối: chiếu hết.', 'One rook holds the seventh rank, the other mates on the eighth. Your king never moved.', 'Một Xe giữ hàng 7, Xe kia chiếu hết ở hàng 8. Vua Trắng không cần nhúc nhích.'],
    ],
    takeaway: ['Fence, check, fence, check. When the king attacks a rook, slide that rook to the far side of the same rank first.', 'Rào, chiếu, rào, chiếu. Khi Vua tấn công một Xe, trượt Xe đó sang đầu kia của cùng hàng trước đã.'],
  },
  'two-bishops-mate': {
    rows: [
      ['Bb2+', 'Ke4', 'Aim both bishops at the centre. Start with the dark one.', 'Hướng cả hai Tượng vào trung tâm. Bắt đầu bằng Tượng ô đen.', 'The long dark diagonal is closed for good.', 'Đường chéo đen dài đã bị khóa hẳn.'],
      ['Bg2+', 'Ke3', 'Place the second bishop beside the first.', 'Đặt Tượng thứ hai song song với Tượng thứ nhất.', 'Two bishops side by side cover neighbouring diagonals: a wall the king cannot cross. From here you walk your king in and move the wall forward.', 'Hai Tượng cạnh nhau giữ hai đường chéo kề nhau: một bức tường Vua không qua được. Từ đây đưa Vua lên và đẩy tường tới.'],
      ['6k1/3B4/6K1/2B5/8/8/8/8 w - - 0 1', 'The wall has pushed the king next to the corner. Your king on g6 is a knight’s move from h8: the ideal square.', 'Bức tường đã dồn Vua về sát góc. Vua Trắng ở g6, cách góc h8 một nước Mã: ô lý tưởng.'],
      ['Be6+', 'Kh8', 'Drive the king into the corner with check.', 'Chiếu để ép Vua vào góc.', 'c5 covers f8 and your king covers f7, g7 and h7: h8 is the only square.', 'Tượng c5 giữ f8, Vua Trắng giữ f7, g7, h7: chỉ còn h8.'],
      ['Bd4#', '', 'Mate with the other bishop on the long diagonal.', 'Chiếu hết bằng Tượng kia trên đường chéo dài.', 'The e6-bishop keeps g8, the d4-bishop gives mate. A quiet move here would have been stalemate, so the last two moves must both be checks.', 'Tượng e6 giữ g8, Tượng d4 chiếu hết. Một nước không chiếu ở đây sẽ là hòa pat, nên hai nước cuối đều phải là chiếu.'],
    ],
    takeaway: ['Bishops side by side make the wall, the king pushes behind it, and any corner works. Finish with two checks in a row to avoid stalemate.', 'Hai Tượng cạnh nhau làm tường, Vua đẩy phía sau, góc nào cũng được. Kết bằng hai nước chiếu liên tiếp để tránh hòa pat.'],
  },
  'bishop-knight-mate': {
    rows: [
      ['7k/8/5K2/6N1/4B3/8/8/8 w - - 0 1', 'The first phase, pushing the king to the edge, comes naturally with three pieces in the centre. Black then runs to the corner your bishop does not control, h8. This lesson is the hard part: from the wrong corner to the right one.', 'Giai đoạn đầu, dồn Vua ra biên, khá tự nhiên khi ba quân đứng ở trung tâm. Đen sẽ chạy về góc mà Tượng không kiểm soát, h8. Bài này là phần khó: lùa Vua từ góc sai sang góc đúng.'],
      ['Nf7+', 'Kg8', 'Push the king out of the wrong corner.', 'Đẩy Vua ra khỏi góc sai.', 'The knight covers h8, so the king cannot go back.', 'Mã giữ h8 nên Vua không quay lại được.'],
      ['Bf5', 'Kf8', 'Make a waiting move.', 'Đi một nước chờ.', 'Black must move, and the only square is f8.', 'Đen buộc phải đi, và chỉ còn ô f8.'],
      ['Bh7', 'Ke8', 'Close g8 behind the king.', 'Khóa ô g8 sau lưng Vua.', 'The king can only move toward a8, the light corner, which is what you want.', 'Vua chỉ còn đi về phía a8, góc ô trắng, đúng ý mình.'],
      ['Ne5', 'Kd8', 'The knight’s route is a W: f7, e5, d7, c5, b7. Start it.', 'Đường đi của Mã là hình chữ W: f7, e5, d7, c5, b7. Bắt đầu.', 'From e5 the knight covers d7 and f7. If the king steps to d8 it looks like an escape, but the net holds.', 'Từ e5, Mã giữ d7 và f7. Vua sang d8 trông như thoát, nhưng lưới vẫn kín.'],
      ['Ke6', 'Kc7', 'Bring your king along.', 'Đưa Vua đi theo.', 'The king runs for the open side. This is the moment most players panic.', 'Vua Đen chạy ra phía trống. Đây là lúc đa số người chơi hoảng.'],
      ['Nd7', 'Kb7', 'Second point of the W: cover b6 and c5.', 'Điểm tiếp theo của chữ W: giữ b6 và c5.', 'The knight blocks the way out on dark squares; the bishop will take the light ones.', 'Mã chặn đường ra ở ô đen; Tượng lo các ô trắng.'],
      ['Bd3', 'Kc6', 'Bishop to the a6–f1 diagonal.', 'Đưa Tượng về đường chéo a6–f1.', 'It covers b5 and a6: the king cannot slip out.', 'Tượng giữ b5 và a6: Vua không lách ra được.'],
      ['Ba6', 'Kc7', 'Take b7 and b5 away.', 'Tước ô b7 và b5.', 'The king is back in a cage of a few squares.', 'Vua lại nằm trong chiếc lồng chỉ vài ô.'],
      ['Bb5', 'Kd8', 'Tighten: cover c6.', 'Siết lại: giữ c6.', 'The bishop protects d7 as well, so the knight is free to move.', 'Tượng còn bảo vệ d7 nên Mã được rảnh.'],
      ['Nb6', 'Kc7', 'Take c8 and d7 from the king.', 'Tước c8 và d7.', 'Black attacks the knight, but the next move comes with check.', 'Đen tấn công Mã, nhưng nước sau là nước chiếu.'],
      ['Nd5+', 'Kd8', 'Move the knight away with check.', 'Rút Mã kèm chiếu.', 'The knight now guards c7 and e7.', 'Mã giờ giữ c7 và e7.'],
      ['Kd6', 'Kc8', 'Face the king on the edge.', 'Đối mặt Vua ở biên.', 'The king can only walk toward a8.', 'Vua Đen chỉ còn đi về phía a8.'],
      ['Ke7', 'Kb7', 'Shut the way back at d8.', 'Khóa đường về ở d8.', 'Your king covers d8 and d7; the king cannot return.', 'Vua Trắng giữ d8, d7; Đen không quay lại được.'],
      ['Kd7', 'Kb8', 'Come closer.', 'Áp sát.', 'c8 and c7 are gone. The king has a8, b8, a7 and b7 left.', 'Mất c8 và c7. Vua chỉ còn a8, b8, a7, b7.'],
      ['Ba6', 'Ka7', 'Take b7 away.', 'Tước ô b7.', 'Black hits the bishop, which has a good square.', 'Đen tấn công Tượng, nhưng Tượng có ô tốt để lui.'],
      ['Bc8', 'Kb8', 'Tuck the bishop on c8, still covering a6 and b7.', 'Giấu Tượng ở c8, vẫn giữ a6 và b7.', 'Your king protects it. Now only the knight is missing.', 'Vua Trắng bảo vệ Tượng. Giờ chỉ thiếu Mã.'],
      ['Nb4', 'Ka7', 'Bring the knight toward a6 and c6.', 'Đưa Mã tới gần a6 và c6.', 'From b4 it can give check on either square.', 'Từ b4, Mã có thể chiếu ở cả hai ô đó.'],
      ['Kc7', 'Ka8', 'Take b8 and b6.', 'Tước b8 và b6.', 'The king is in the light corner at last.', 'Cuối cùng Vua đã ở góc ô trắng.'],
      ['Bb7+', 'Ka7', 'Check on the long light diagonal.', 'Chiếu trên đường chéo trắng dài.', 'a7 is the only move.', 'Chỉ còn nước a7.'],
      ['Nc6#', '', 'Mate with the knight.', 'Chiếu hết bằng Mã.', 'The bishop covers a8 and a6, your king covers b6 and b8.', 'Tượng giữ a8, a6; Vua Trắng giữ b6, b8.'],
    ],
    takeaway: ['Mate happens only in a corner of the bishop’s colour. The knight walks the W (f7, e5, d7, …) while the bishop and king close the squares behind.', 'Chỉ chiếu hết được ở góc cùng màu với Tượng. Mã đi hình chữ W (f7, e5, d7, …), Tượng và Vua khóa các ô phía sau.'],
  },
  'knight-vs-rook-pawn': {
    rows: [
      ['Na2+', 'Kb3', 'The pawn is one step from a2. Gain time with check.', 'Tốt sắp xuống a2. Chiếu để được thêm nước.', 'The knight is on a2, in front of the pawn, before Black could push.', 'Mã đã đứng ở a2, ngay trước Tốt, trước khi Đen kịp đẩy.'],
      ['Nc1+', 'Kb2', 'The king attacks the knight: check again instead of running.', 'Vua tấn công Mã: chiếu tiếp thay vì bỏ chạy.', 'c1 is the only square that also keeps a2 covered.', 'Chỉ có c1 vừa thoát vừa giữ được a2.'],
      ['Nd3+', 'Ka1', 'Keep checking while staying near a2.', 'Tiếp tục chiếu mà vẫn ở gần a2.', 'The king hides in the corner, in front of its own pawn.', 'Vua trốn vào góc, đứng ngay trước Tốt của mình.'],
      ['Nb4', 'a2', 'Cover a2 again.', 'Giữ lại ô a2.', 'If the pawn steps to a2, the knight takes it.', 'Tốt bước xuống a2 là Mã ăn.'],
      ['Nxa2', '', 'Take the pawn: draw.', 'Ăn Tốt: hòa.', 'Without the pawn Black cannot win.', 'Hết Tốt, Đen không thể thắng.'],
    ],
    takeaway: ['Circle around the square in front of the pawn, with checks whenever the king comes near. On the seventh rank a rook pawn beats the knight, so stop it earlier.', 'Lượn quanh ô trước mặt Tốt, chiếu mỗi khi Vua áp sát. Tốt biên đã tới hàng 7 thì Mã thường thua, nên phải chặn sớm hơn.'],
  },
  'knight-covers-queening-square': {
    rows: [
      ['Nd3', 'c1=Q+', 'The pawn queens next move. Cover c1 now.', 'Tốt phong cấp ở nước sau. Phải giữ c1 ngay.', 'Nd3 is the only square from which the knight reaches c1.', 'Chỉ ở d3 Mã mới với tới c1.'],
      ['Nxc1', '', 'Take the new queen.', 'Ăn Hậu mới.', 'Draw. The knight did not have to stop the pawn, only to cover its last square.', 'Hòa. Mã không cần chặn Tốt, chỉ cần giữ ô cuối cùng.'],
    ],
    takeaway: ['Count backwards from the queening square: from which squares does the knight attack it, and can it reach one this move?', 'Đếm ngược từ ô phong cấp: Mã đứng ở những ô nào thì giữ được nó, và có tới kịp ngay nước này không?'],
  },
  'knight-check-for-tempo': {
    rows: [
      ['Nc3+', 'Ka3', 'The knight needs one move more than it has. Find a check that also hits e2.', 'Mã đang thiếu một nước. Tìm nước chiếu mà đồng thời đánh vào e2.', 'Black has to answer the check, so the pawn cannot queen this move.', 'Đen phải đỡ chiếu nên chưa kịp phong cấp.'],
      ['Nxe2', '', 'Collect the pawn.', 'Ăn Tốt.', 'A fork of king and pawn: draw.', 'Đòn đôi Vua và Tốt: hòa.'],
    ],
    takeaway: ['When you are one move short, look at every check first.', 'Khi thiếu đúng một nước, hãy xem hết các nước chiếu trước.'],
  },
  'knight-in-front-of-rook-pawn': {
    rows: [
      ['Nb4', 'a2', 'Get to a square that covers a2 before the pawn arrives.', 'Tới ô giữ được a2 trước khi Tốt đến.', 'The pawn can only step into the knight’s fire.', 'Tốt chỉ còn cách bước vào tầm Mã.'],
      ['Nxa2', '', 'Take it.', 'Ăn Tốt.', 'Draw.', 'Hòa.'],
    ],
    takeaway: ['Against a rook pawn, cover the square in front of it while the pawn is still on the sixth rank or earlier.', 'Với Tốt biên, phải giữ ô ngay trước nó khi Tốt còn ở hàng 6 hoặc sớm hơn.'],
  },
  'knight-check-then-block': {
    rows: [
      ['Nd2+', 'Kc3', 'The knight is two moves from the h-pawn. Start with a check.', 'Mã cách Tốt h hai nước. Bắt đầu bằng nước chiếu.', 'The check gained the move, and Black attacks the knight only now.', 'Nước chiếu lấy thêm được một nhịp, giờ Đen mới tấn công Mã.'],
      ['Nf1', 'h2', 'Cover h2.', 'Giữ ô h2.', 'From f1 the knight hits h2. Nf3 does the same job.', 'Từ f1, Mã giữ h2. Nước Nf3 cũng có tác dụng tương tự.'],
      ['Nxh2', '', 'Take the pawn.', 'Ăn Tốt.', 'Draw.', 'Hòa.'],
    ],
    takeaway: ['Plan the whole route first (b1–d2–f1), then see whether a check is on the way.', 'Vạch cả đường đi trước (b1–d2–f1), rồi xem trên đường có nước chiếu nào không.'],
  },
  'queen-vs-pawn': {
    rows: [
      ['Qg2+', 'Kc1', 'Never let the pawn queen: check or pin on every move.', 'Không bao giờ để Tốt phong cấp: nước nào cũng phải chiếu hoặc ghim.', 'The king steps next to its pawn.', 'Vua Đen bước sát Tốt của mình.'],
      ['Qc6+', 'Kd2', 'Come closer with checks.', 'Tiến gần dần bằng các nước chiếu.', 'The queen approaches the pawn in zigzags.', 'Hậu tiến lại gần Tốt theo hình chữ chi.'],
      ['Qb5', 'Kc2', 'Attack the pawn from behind: b1 is covered.', 'Đánh Tốt từ phía sau: b1 đã bị giữ.', 'If the pawn queens on b1, you take it. Black must bring the king back to protect.', 'Tốt lên b1 là bị ăn. Đen phải đưa Vua về giữ.'],
      ['Qc4+', 'Kd2', 'One step closer with check.', 'Chiếu và gần thêm một bước.', 'The queen is getting next to the pawn.', 'Hậu sắp đứng cạnh Tốt.'],
      ['Qb3', 'Kc1', 'Attack b2 from right behind it.', 'Đánh b2 từ ngay phía sau.', 'Only Kc1 protects the pawn.', 'Chỉ còn Kc1 để giữ Tốt.'],
      ['Qc3+', 'Kb1', 'This is the key check: it forces the king in front of its own pawn.', 'Nước chiếu mấu chốt: ép Vua đứng chắn trước Tốt của chính mình.', 'The king blocks b1, so nothing threatens to queen. You have one free move.', 'Vua chắn ô b1 nên Đen không dọa phong cấp. Bạn có một nước rảnh.'],
      ['Kg7', '', 'Spend the free move on your king.', 'Dùng nước rảnh cho Vua.', 'Repeat the same dance: each time the king is forced to b1, your king comes one step nearer, until it helps to win the pawn or give mate.', 'Lặp lại điệu này: mỗi lần Vua Đen bị ép về b1, Vua Trắng tiến một bước, cho tới khi cùng ăn Tốt hoặc chiếu hết.'],
    ],
    takeaway: ['Zigzag closer with checks, force the king in front of the pawn, step with your king, repeat.', 'Chiếu chữ chi để lại gần, ép Vua chắn trước Tốt, tiến Vua một bước, rồi lặp lại.'],
  },
  'queen-pins-knight-pawn': {
    rows: [
      ['Qg7', 'Ka2', 'Pin the pawn to its king on the long diagonal.', 'Ghim Tốt vào Vua trên đường chéo dài.', 'b1=Q is illegal while the king stands on a1, so Black must move the king.', 'Khi Vua ở a1, đi b1=Q là phạm luật, nên Đen phải đi Vua.'],
      ['Qf7+', 'Ka1', 'Now b1 is threatened again: check.', 'Giờ Đen lại dọa phong cấp: chiếu.', 'The king is sent back into the pin.', 'Vua bị đuổi trở lại đường ghim.'],
      ['Qf6', 'Ka2', 'Pin again, one square closer.', 'Ghim lần nữa, gần hơn một ô.', 'Same idea, better square.', 'Cùng ý tưởng, ô tốt hơn.'],
      ['Qf2', 'Kb3', 'Pin along the second rank.', 'Ghim theo hàng 2.', 'From f2 the queen also reaches the first rank.', 'Từ f2, Hậu còn với tới hàng 1.'],
      ['Qf1', '', 'Guard b1 for good.', 'Giữ hẳn ô b1.', 'The pawn can never queen now and your king is free to walk in.', 'Tốt không bao giờ phong cấp được nữa, Vua Trắng thong thả đi vào.'],
    ],
    takeaway: ['A pin stops a pawn as surely as a check, and it does not chase the king to a better square.', 'Ghim cũng chặn được Tốt như chiếu, mà không đuổi Vua sang ô tốt hơn.'],
  },
  'queen-rook-pawn-king-near': {
    rows: [
      ['Ke3', 'Kb1', 'Black is stuck in the corner. Use the time to bring the king, not to check.', 'Đen kẹt ở góc. Tận dụng thời gian để đưa Vua tới, đừng chiếu.', 'Black’s king left the corner to threaten a1=Q.', 'Vua Đen rời góc để dọa a1=Q.'],
      ['Qb5+', 'Kc2', 'Stop the pawn with check.', 'Chặn Tốt bằng nước chiếu.', 'The king is driven out of its shelter.', 'Vua bị đuổi khỏi chỗ trú.'],
      ['Qc4+', 'Kb2', 'Check again, closer.', 'Chiếu tiếp, gần hơn.', 'The king returns next to the pawn.', 'Vua quay lại bên Tốt.'],
      ['Kd2', 'a1=Q', 'Let Black queen! The king closes c1, c2 and d1.', 'Cứ để Đen phong cấp! Vua Trắng khóa c1, c2 và d1.', 'The new queen stands in the corner and cannot help its king.', 'Hậu mới kẹt ở góc, không cứu được Vua mình.'],
      ['Qb4+', 'Ka2', 'Check: only a2 is left.', 'Chiếu: chỉ còn a2.', 'The king is locked in by its own queen.', 'Vua bị chính Hậu của mình chặn.'],
      ['Kc2', '', 'Take b1 away and threaten Qb3 mate.', 'Tước ô b1 và dọa Qb3 chiếu hết.', 'Black has a new queen and is still lost.', 'Đen có Hậu mới mà vẫn thua.'],
    ],
    takeaway: ['Against a rook pawn you win only when your king is about two moves away: then let the pawn queen and mate.', 'Trước Tốt biên, chỉ thắng khi Vua mình cách chừng hai nước: khi đó cứ để Tốt phong cấp rồi chiếu hết.'],
  },
  'queen-bishop-pawn-king-near': {
    rows: [
      ['Kb4', 'Kb2', 'Head for b3, where the king helps to mate.', 'Tiến về b3, nơi Vua giúp chiếu hết.', 'Black steps out so that the pawn can queen.', 'Đen bước ra để Tốt phong cấp.'],
      ['Qf2', 'Kb1', 'Pin the pawn along the second rank.', 'Ghim Tốt theo hàng 2.', 'The pawn cannot move, so the king must step aside.', 'Tốt không đi được nên Vua phải tránh.'],
      ['Kb3', 'c1=Q', 'Take a2 and c2 from the king and let it queen.', 'Chiếm a2, c2 và cứ để Đen phong cấp.', 'Black’s new queen blocks c1.', 'Hậu mới của Đen lại chắn ô c1.'],
      ['Qa2#', '', 'Mate, protected by the king.', 'Chiếu hết, Hậu có Vua bảo vệ.', 'One move before the new queen could do anything.', 'Trước khi Hậu mới kịp làm gì.'],
    ],
    takeaway: ['When your king reaches b3, Black’s new queen comes too late. Count king moves, not checks.', 'Khi Vua Trắng tới b3, Hậu mới của Đen đã quá muộn. Hãy đếm nước Vua chứ đừng đếm nước chiếu.'],
  },
  'queen-c-pawn-king-far': {
    rows: [
      ['Kb2', 'Qb4+', 'Protect the pawn and threaten to queen.', 'Giữ Tốt và dọa phong cấp.', 'White must check, or the pawn queens.', 'Trắng buộc phải chiếu, nếu không Tốt phong cấp.'],
      ['Ka2', 'Qc3', 'Step to the corner side, not in front of the pawn.', 'Đi về phía góc, không đứng chắn Tốt.', 'c1 stays open, so White gets no free move for the king.', 'Ô c1 vẫn trống nên Trắng không có nước rảnh cho Vua.'],
      ['Kb1', 'Qb3+', 'Threaten c1=Q again.', 'Lại dọa c1=Q.', 'The queen is close, but it has to keep checking.', 'Hậu đã sát nhưng vẫn phải chiếu tiếp.'],
      ['Ka1', 'Qxc2', 'Leave the pawn to its fate: go to the corner!', 'Bỏ mặc Tốt: vào góc!', 'If White takes on c2 it is stalemate. If not, the pawn queens. Draw either way.', 'Trắng ăn c2 là hòa pat, không ăn thì Tốt phong cấp. Đằng nào cũng hòa.'],
    ],
    takeaway: ['With a bishop pawn on the seventh, the corner next to it is your fortress: Ka1 and the pawn is poisoned.', 'Với Tốt cột Tượng ở hàng 7, góc bên cạnh là pháo đài: Vua vào a1 là Tốt thành mồi độc.'],
  },
  'queen-a-pawn-king-far': {
    rows: [
      ['Kb2', 'Qe2+', 'Guard a1 and threaten to queen.', 'Giữ a1 và dọa phong cấp.', 'White can only check.', 'Trắng chỉ còn cách chiếu.'],
      ['Kb1', 'Qb5+', 'Stay beside the pawn.', 'Ở sát bên Tốt.', 'a1=Q is threatened every time the checks stop.', 'Hễ ngừng chiếu là a1=Q.'],
      ['Ka1', '', 'Hide in front of the pawn: here blocking it is good.', 'Trốn vào góc trước Tốt: lần này chắn Tốt lại là hay.', 'The king has no moves, so White must release the queen’s grip or it is stalemate. White’s king never gets time to come closer.', 'Vua hết nước nên Trắng phải nới Hậu, nếu không là hòa pat. Vua Trắng không bao giờ có thời gian lại gần.'],
    ],
    takeaway: ['Rook pawn: hide in the corner in front of it. White has no useful move because every quiet one is stalemate.', 'Tốt biên: trốn vào góc trước Tốt. Trắng không có nước nào hay vì cứ đi êm là hòa pat.'],
  },
  'rook-vs-pawn': {
    rows: [
      ['Kf2', 'Kd3', 'Bring the king: the rook is already well placed.', 'Đưa Vua về: Xe đã đứng tốt rồi.', 'Black blocks your king with his own. This is called shouldering.', 'Đen dùng Vua mình cản đường Vua Trắng, gọi là hích vai.'],
      ['Rb1', 'Kc3', 'Attack the pawn from in front and make Black defend.', 'Đánh Tốt từ phía trước, bắt Đen phải giữ.', 'The black king has to leave d3, so the way is open.', 'Vua Đen phải rời d3, đường đã thông.'],
      ['Ke3', 'b3', 'Walk through the gap.', 'Đi qua khe hở vừa mở.', 'Your king is one step from c1 and c2.', 'Vua Trắng chỉ còn cách c1, c2 một bước.'],
      ['Rc1+', 'Kb2', 'Check to push the king ahead of its pawn’s path.', 'Chiếu để đẩy Vua Đen ra trước Tốt.', 'The king now blocks its own pawn.', 'Vua Đen giờ chắn đường Tốt của mình.'],
      ['Kd2', '', 'Protect the rook and close c2.', 'Giữ Xe và khóa c2.', 'King and rook stand together against a pawn that cannot advance. It will be lost.', 'Vua và Xe cùng vây một con Tốt không tiến được. Tốt sẽ mất.'],
    ],
    takeaway: ['King first. Every rook move that does not gain a tempo costs you one.', 'Vua đi trước. Mỗi nước Xe không được lợi nhịp là một nhịp bị mất.'],
  },
  saavedra: {
    rows: [
      ['c7', 'Rd6+', 'Threaten to queen. Now Black must check.', 'Dọa phong cấp. Đen buộc phải chiếu.', 'The rook cannot get in front of the pawn in time, so checks are the only defence.', 'Xe không kịp chặn nữa nên chỉ còn cách chiếu.'],
      ['Kb5', 'Rd5+', 'Walk down the b-file. On c5 you would allow Rd1, then Rc1+.', 'Đi dọc cột b xuống. Nếu lên c5 thì Đen có Rd1 rồi Rc1+.', 'The c-file stays free of your king, so no skewer.', 'Vua không đứng trên cột c nên không bị xiên.'],
      ['Kb4', 'Rd4+', 'Keep going down.', 'Tiếp tục đi xuống.', 'Same reason: stay on the b-file.', 'Cùng lý do: ở yên trên cột b.'],
      ['Kb3', 'Rd3+', 'One more step.', 'Thêm một bước.', 'The rook runs out of distance.', 'Xe sắp hết khoảng cách.'],
      ['Kc2', 'Rd4', 'Now attack the rook: checks are over.', 'Giờ tấn công Xe: Đen hết nước chiếu.', 'Black’s trick: c8=Q? Rc4+! Qxc4 is stalemate.', 'Bẫy của Đen: c8=Q? Rc4+! Qxc4 là hòa pat.'],
      ['c8=R', 'Ra4', 'Promote to a rook. It avoids the stalemate and threatens mate on a8.', 'Phong cấp thành Xe: tránh hòa pat và dọa chiếu hết ở a8.', 'Black must stop Ra8 mate with the rook.', 'Đen phải dùng Xe chặn Ra8 chiếu hết.'],
      ['Kb3', '', 'Two threats at once: Kxa4 and Rc1 mate.', 'Hai đe dọa cùng lúc: Kxa4 và Rc1 chiếu hết.', 'Black cannot meet both. This is why the study is famous.', 'Đen không đỡ được cả hai. Vì thế thế cờ này nổi tiếng.'],
    ],
    takeaway: ['Escape checks on the neighbouring file, and before you promote ask whether a queen gives stalemate.', 'Tránh chiếu trên cột bên cạnh, và trước khi phong cấp hãy hỏi: phong Hậu có thành hòa pat không?'],
  },
  'rook-attacks-pawn-from-side': {
    rows: [
      ['Re3', 'f2', 'Attack the pawn at once, before the king reaches it.', 'Đánh Tốt ngay, trước khi Vua Đen tới giữ.', 'The king on d5 is one move too far, so the pawn must run.', 'Vua ở d5 thiếu một nước nên Tốt phải chạy.'],
      ['Rf3', 'Ke4', 'Go behind the runaway pawn.', 'Vòng ra sau con Tốt đang chạy.', 'From f3 the rook sees f2 and f1.', 'Từ f3, Xe nhìn cả f2 lẫn f1.'],
      ['Rxf2', '', 'Take it.', 'Ăn Tốt.', 'King and rook win from here.', 'Vua và Xe thắng tiếp dễ dàng.'],
    ],
    takeaway: ['First from the side, then from behind. The rook alone wins a pawn the king has not reached yet.', 'Đánh ngang trước, rồi đánh từ sau. Xe một mình cũng ăn được Tốt khi Vua đối phương chưa tới kịp.'],
  },
  'rook-behind-the-pawn': {
    rows: [
      ['Rd6', 'Kb2', 'Put the rook behind the pawn: it covers d2 and d1 at once.', 'Đặt Xe sau lưng Tốt: giữ cả d2 lẫn d1.', 'Queening now loses the queen to Rxd1. Black’s king is a move short of c2.', 'Phong cấp lúc này sẽ mất Hậu vì Rxd1. Vua Đen còn thiếu một nước mới tới c2.'],
      ['Rxd2+', '', 'Take the pawn.', 'Ăn Tốt.', 'King and rook against king is a win.', 'Vua và Xe chống Vua là thắng.'],
    ],
    takeaway: ['Behind the pawn the rook covers every square it still has to cross.', 'Đứng sau Tốt, Xe giữ mọi ô nó còn phải đi qua.'],
  },
  'rook-controls-queening-square': {
    rows: [
      ['Rg1', 'Kh2', 'Guard c1 along the first rank.', 'Giữ c1 dọc hàng 1.', 'c1=Q would lose the queen at once. Black attacks the rook.', 'c1=Q sẽ mất Hậu ngay. Đen quay sang tấn công Xe.'],
      ['Rc1', 'Kg2', 'Step away from the king and in front of the pawn.', 'Tránh Vua và đứng ngay trước Tốt.', 'The pawn is blocked and attacked.', 'Tốt vừa bị chặn vừa bị tấn công.'],
      ['Rxc2+', '', 'Take it with check.', 'Ăn Tốt kèm chiếu.', 'Nothing is left to stop the win.', 'Không còn gì cản được chiến thắng.'],
    ],
    takeaway: ['If you cannot get behind the pawn, take the rank it queens on.', 'Không vòng ra sau Tốt được thì chiếm hàng phong cấp.'],
  },
  'pawn-and-king-hold-rook': {
    rows: [
      ['c3', 'Rc6', 'Push while the white king is still far away.', 'Đẩy Tốt khi Vua Trắng còn xa.', 'The king on b2 already guards c2 and c1.', 'Vua ở b2 đã giữ sẵn c2 và c1.'],
      ['c2', 'Rb6+', 'Push again.', 'Đẩy tiếp.', 'White has to check, or the pawn queens.', 'Trắng phải chiếu, nếu không Tốt phong cấp.'],
      ['Ka1', 'Rc6', 'Step aside without blocking the pawn.', 'Tránh sang bên, không chắn Tốt.', 'The rook must return to the c-file.', 'Xe buộc phải quay lại cột c.'],
      ['Kb2', '', 'Guard c1 and c2 again.', 'Lại giữ c1 và c2.', 'White can only give the rook for the pawn or check for ever: draw.', 'Trắng chỉ còn cách đổi Xe lấy Tốt hoặc chiếu mãi: hòa.'],
    ],
    takeaway: ['King beside the pawn plus an enemy king two files away means the pawn costs a rook.', 'Vua đứng cạnh Tốt, Vua đối phương còn xa hai cột: Tốt đổi được cả Xe.'],
  },
  'king-supports-pawn': {
    rows: [
      ['Kd3', 'Rd6+', 'Protect e2 and stay next to the queening square.', 'Giữ e2 và ở sát ô phong cấp.', 'Rxe2 Kxe2 is a dead draw, so White tries a check.', 'Rxe2 Kxe2 là hòa ngay nên Trắng thử chiếu.'],
      ['Kc2', 'Re6', 'Walk toward d1 and d2.', 'Đi về phía d1, d2.', 'The rook has to go back and watch the pawn.', 'Xe phải quay lại canh Tốt.'],
      ['Kd2', '', 'Support e1.', 'Đỡ ô e1.', 'The pawn queens next, so White must give the rook.', 'Nước sau Tốt phong cấp nên Trắng phải thí Xe.'],
    ],
    takeaway: ['Do not queen into the rook’s fire. One king move to d2 makes the promotion certain.', 'Đừng phong cấp vào tầm Xe. Một nước Vua về d2 là chắc chắn phong được.'],
  },
  'king-stops-rook-takes': {
    rows: [
      ['Kd2', 'Kb3', 'Head for c2: king and rook must cover b1 together.', 'Tiến về c2: Vua và Xe phải cùng giữ b1.', 'Black’s king supports the pawn, but too slowly.', 'Vua Đen tới giữ Tốt nhưng chậm.'],
      ['Rb1', 'Ka2', 'Block the pawn with the rook.', 'Dùng Xe chặn ngay trước Tốt.', 'Black attacks the rook, but your king is close enough.', 'Đen tấn công Xe, nhưng Vua Trắng đã đủ gần.'],
      ['Kc2', '', 'Protect the rook and trap the pawn.', 'Giữ Xe và bắt chết Tốt.', 'The black king cannot take on b1 because your king guards it. Rxb2 follows.', 'Vua Đen không ăn được b1 vì Vua Trắng đang giữ. Nước sau là Rxb2.'],
    ],
    takeaway: ['Rook in front of the pawn, king beside it: together they win a pawn on the seventh.', 'Xe chặn trước, Vua đứng cạnh: cùng nhau ăn được cả Tốt ở hàng 7.'],
  },
};
