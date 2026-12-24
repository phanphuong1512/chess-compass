import type { Script } from '@/lib/lessons/guided';

/** Rook endings with one and two pawns. */
export const ROOK_GUIDES: Record<string, Script> = {
  lucena: {
    rows: [
      ['Rd1+', 'Ke7', 'Your king is locked in. Push the black king one file further away.', 'Vua mình đang bị nhốt. Đẩy Vua Đen ra xa thêm một cột.', 'Now c7 is free for your king. But if it walks out at once, the checks never end.', 'Giờ Vua ra được c7. Nhưng ra ngay thì sẽ bị chiếu mãi.'],
      ['Rd4', 'Ra1', 'Build the bridge: rook to the fourth rank.', 'Xây cầu: đưa Xe lên hàng 4.', 'The rook waits where it can block a check later.', 'Xe chờ sẵn ở chỗ sẽ chắn được nước chiếu sau này.'],
      ['Kc7', 'Rc1+', 'Walk out.', 'Đưa Vua ra.', 'The checks start.', 'Đen bắt đầu chiếu.'],
      ['Kb6', 'Rb1+', 'Go toward the rook, staying next to the pawn.', 'Đi về phía Xe mà vẫn cạnh Tốt.', 'The black rook also watches b7 from behind.', 'Xe Đen còn nhìn vào b7 từ phía sau.'],
      ['Kc6', 'Rc1+', 'Keep protecting b7.', 'Vẫn giữ b7.', 'Black has nothing better than another check.', 'Đen không có nước nào khác ngoài chiếu.'],
      ['Kb5', 'Rb1+', 'Come down to the fourth-rank bridge.', 'Xuống gần cây cầu ở hàng 4.', 'The last check.', 'Nước chiếu cuối cùng.'],
      ['Rb4', '', 'Block the check: the bridge is complete.', 'Chắn chiếu: cây cầu đã xong.', 'No more checks, and b8=Q follows.', 'Hết chiếu, nước sau là b8=Q.'],
    ],
    takeaway: ['Lucena in three words: push away, fourth rank, block. Every won rook ending tries to reach it.', 'Lucena gói trong ba bước: đẩy Vua ra, Xe lên hàng 4, chắn chiếu. Mọi tàn cuộc Xe thắng đều hướng về đây.'],
  },
  philidor: {
    rows: [
      ['Rh6', 'Ra7', 'Keep the rook on the sixth rank so that White’s king cannot step forward.', 'Giữ Xe ở hàng 6 để Vua Trắng không bước lên được.', 'Your king stands on the queening square. White can only wait or push.', 'Vua Đen đứng ở ô phong cấp. Trắng chỉ còn chờ hoặc đẩy Tốt.'],
      ['Rb6', 'e6', 'Wait along the same rank.', 'Đi chờ trên cùng hàng.', 'The pawn moves up and takes e6, the shelter of its own king.', 'Tốt tiến lên và chiếm mất chỗ trú của chính Vua mình.'],
      ['Rb1', 'Kf6', 'Now, and only now, go to the first rank.', 'Bây giờ, và chỉ bây giờ, mới xuống hàng 1.', 'The king attacks, but nothing shields it from behind.', 'Vua Trắng lên tấn công, nhưng phía sau không có gì che.'],
      ['Rf1+', 'Ke5', 'Check from behind.', 'Chiếu từ phía sau.', 'The rook is far away, so the king cannot approach it.', 'Xe ở rất xa nên Vua không đuổi được.'],
      ['Re1+', '', 'Keep checking.', 'Tiếp tục chiếu.', 'The king cannot both escape and protect e6. Draw.', 'Vua không thể vừa thoát vừa giữ e6. Hòa.'],
    ],
    takeaway: ['Sixth rank until the pawn moves there, then first rank and checks.', 'Ở hàng 6 cho tới khi Tốt lên đó, rồi xuống hàng 1 mà chiếu.'],
  },
  'cut-off-king': {
    rows: [
      ['Rd1+', 'Kc3', 'Drive the king off the d-file, away from your pawn.', 'Đuổi Vua Đen khỏi cột d, xa Tốt mình.', 'The d-file is a wall now.', 'Cột d giờ là bức tường.'],
      ['e4', 'Kc2', 'Advance while the king is cut off.', 'Tiến Tốt khi Vua Đen bị cắt.', 'Black attacks the rook.', 'Đen tấn công Xe.'],
      ['Rd5', 'Kc3', 'Stay on the d-file, protected by the pawn.', 'Vẫn ở cột d, có Tốt bảo vệ.', 'The wall holds.', 'Tường vẫn vững.'],
      ['e5', 'Kc4', 'Push again.', 'Đẩy tiếp.', 'The king hits the rook once more.', 'Vua lại đánh Xe.'],
      ['Rd1', 'Kc5', 'Go back down the same file.', 'Lùi dọc cùng cột.', 'Far from the king, same wall.', 'Xa Vua, tường vẫn nguyên.'],
      ['Ke3', '', 'Bring your king to the pawn.', 'Đưa Vua lên với Tốt.', 'King and pawn walk up together; Black watches from the other side.', 'Vua và Tốt cùng đi lên; Đen đứng nhìn từ bên kia tường.'],
    ],
    takeaway: ['The rook’s best job is not checking but holding a file between the king and your pawn.', 'Việc hay nhất của Xe không phải chiếu mà là giữ cột ngăn Vua đối phương với Tốt mình.'],
  },
  vancura: {
    rows: [
      ['R7/6k1/P4r2/8/3K4/8/8/8 b - - 0 1', 'This is the set-up to aim for: your rook attacks the pawn from the side, your king waits on g7 (or h7), and White’s rook is stuck in front of its pawn.', 'Đây là thế cần đạt: Xe Đen đánh Tốt từ bên hông, Vua chờ ở g7 (hoặc h7), Xe Trắng kẹt trước Tốt của mình.'],
      ['Rb6', 'Kc5', 'Keep hitting a6 along the sixth rank.', 'Tiếp tục đánh a6 dọc hàng 6.', 'White’s rook may not leave a8, or a6 falls.', 'Xe Trắng không rời a8 được vì sẽ mất a6.'],
      ['Rf6', 'Kb5', 'The king attacks you: slide away on the same rank.', 'Vua Trắng tới đánh: trượt ra xa trên cùng hàng.', 'White’s king now protects the pawn, so the rook is about to be free.', 'Vua Trắng đã giữ Tốt, Xe sắp được tự do.'],
      ['Rf5+', 'Kb6', 'So give checks from the side.', 'Vậy thì chiếu từ bên hông.', 'The king has no shelter from side checks.', 'Vua không có chỗ trốn các nước chiếu ngang.'],
      ['Rf6+', 'Kb7', 'Check again.', 'Chiếu tiếp.', 'It runs up the board.', 'Vua chạy lên trên.'],
      ['Rf7+', '', 'And again.', 'Và tiếp tục.', 'As soon as the king leaves, go back to the sixth rank and attack a6. Draw.', 'Vua vừa rời đi là quay về hàng 6 đánh a6. Hòa.'],
    ],
    takeaway: ['Rook on the side, king on g7 or h7: attack the pawn, check when the king protects it, then attack again.', 'Xe ở bên hông, Vua ở g7 hoặc h7: đánh Tốt, chiếu khi Vua tới giữ, rồi lại đánh Tốt.'],
  },
  'skewer-along-the-rank': {
    rows: [
      ['Rb7+', 'Kd6', 'King and rook share the seventh rank. Check through the king.', 'Vua và Xe cùng ở hàng 7. Chiếu xiên qua Vua.', 'The king must step off the rank.', 'Vua buộc phải rời hàng.'],
      ['Rxh7', '', 'Take the rook behind it.', 'Ăn Xe phía sau.', 'A rook up with a passed pawn.', 'Hơn hẳn một Xe và còn Tốt thông.'],
    ],
    takeaway: ['Before every rook move, look whether two enemy pieces stand on one line.', 'Trước mỗi nước Xe, xem có hai quân đối phương nằm trên một đường không.'],
  },
  'skewer-along-the-file': {
    rows: [
      ['Re6+', 'Kf3', 'King and rook share the e-file.', 'Vua và Xe cùng ở cột e.', 'The king must leave the file.', 'Vua phải rời cột.'],
      ['Rxe1', '', 'Take the rook.', 'Ăn Xe.', 'g4 will fall, but rook against king wins.', 'Tốt g4 sẽ mất nhưng Xe chống Vua vẫn thắng.'],
    ],
    takeaway: ['The same trick works on files. The attacker needs a safe checking square on that line.', 'Mẹo này cũng dùng được trên cột. Chỉ cần một ô chiếu an toàn trên đường đó.'],
  },
  'cut-the-king-off-by-a-file': {
    rows: [
      ['Rg1', 'Ra4', 'Put the rook on the g-file: the king on h7 is shut out.', 'Đặt Xe lên cột g: Vua h7 bị nhốt ngoài.', 'Any slower move lets Kg7 or Kg6 in.', 'Chậm một nước là Vua Đen chen vào được.'],
      ['Ke3', 'Rb4', 'Bring the king toward the pawn.', 'Đưa Vua về phía Tốt.', 'Black guards the fourth rank to keep you back.', 'Đen giữ hàng 4 để cản Vua bạn.'],
      ['Kd3', 'Ra4', 'Walk along until the rook runs out of useful squares.', 'Đi dọc cho tới khi Xe Đen hết ô tốt.', 'The rook has to keep the rank, the king is locked out.', 'Xe phải giữ hàng, Vua thì bị nhốt.'],
      ['e6', '', 'Push: the king cannot come.', 'Đẩy Tốt: Vua Đen không tới được.', 'Next your king goes to c3 and up the board to help the pawn.', 'Tiếp theo Vua bạn vòng qua c3 lên giúp Tốt.'],
    ],
    takeaway: ['Cut off first, then king, then pawn.', 'Cắt Vua trước, rồi đưa Vua mình lên, cuối cùng mới đẩy Tốt.'],
  },
  'attack-the-pawn-from-the-side': {
    rows: [
      ['Ra5', 'e6', 'Attack the pawn sideways while White’s king is far away.', 'Đánh Tốt từ bên hông khi Vua Trắng còn xa.', 'White has to push it without support.', 'Trắng phải đẩy Tốt mà không có Vua hỗ trợ.'],
      ['Kd6', 'e7+', 'Bring the king to the pawn.', 'Đưa Vua tới Tốt.', 'White uncovers a check, but the pawn is lost.', 'Trắng mở chiếu, nhưng Tốt không giữ được.'],
      ['Kxe7', '', 'Take it.', 'Ăn Tốt.', 'Rook against rook: draw.', 'Xe chống Xe: hòa.'],
    ],
    takeaway: ['An advanced pawn without its king is a target: rook from the side, king from the front.', 'Tốt tiến xa mà thiếu Vua là mục tiêu: Xe đánh ngang, Vua đón đầu.'],
  },
  'save-the-rook-win-the-pawn': {
    rows: [
      ['Rb7', 'Rc1', 'Leave the attacked file and hit b6 in one move.', 'Vừa rời cột bị tấn công vừa đánh b6.', 'White’s king cannot protect the pawn in time.', 'Vua Trắng không giữ Tốt kịp.'],
      ['Rxb6', '', 'Take it.', 'Ăn Tốt.', 'Draw.', 'Hòa.'],
    ],
    takeaway: ['When a piece is attacked, first look for a retreat that creates a threat.', 'Khi bị tấn công, hãy tìm nước lui có kèm đe dọa trước.'],
  },
  'king-goes-toward-the-pawn': {
    rows: [
      ['Kg8', 'd6', 'Walk toward the pawn at once.', 'Đi ngay về phía Tốt.', 'The rook alone would not be enough.', 'Một mình Xe không đủ.'],
      ['Kf8', 'Re1', 'Attack the rook and gain time.', 'Đánh Xe để được thêm nhịp.', 'The white rook has to leave e7.', 'Xe Trắng phải rời e7.'],
      ['Rb6', 'd7', 'Attack the pawn from the side.', 'Đánh Tốt từ bên hông.', 'It runs one square too far.', 'Tốt chạy lên thêm một ô.'],
      ['Rb8', 'd8=Q+', 'Guard d8.', 'Giữ d8.', 'The queen lasts one move.', 'Hậu mới chỉ sống được một nước.'],
      ['Rxd8', '', 'Take it.', 'Ăn.', 'Draw.', 'Hòa.'],
    ],
    takeaway: ['A passive king loses rook endings. Move it toward the pawn first.', 'Vua thụ động là thua tàn cuộc Xe. Hãy đưa Vua về phía Tốt trước.'],
  },
  'check-before-the-pawn-runs': {
    rows: [
      ['Rb8+', 'Kc5', 'King and rook stand on the b-file: skewer.', 'Vua và Xe Trắng cùng ở cột b: đòn xiên.', 'The king must step off.', 'Vua phải tránh ra.'],
      ['Rxb3', 'a6', 'Take the rook.', 'Ăn Xe.', 'The a-pawn runs with the king’s help.', 'Tốt a chạy cùng Vua.'],
      ['Rb1', 'a7', 'Get behind the pawn.', 'Vòng ra sau Tốt.', 'Next you go to a1.', 'Nước sau sẽ về a1.'],
      ['Ra1', 'Kb6', 'Cover a8 through the pawn.', 'Giữ a8 xuyên qua Tốt.', 'White protects it one last time.', 'Trắng giữ Tốt lần cuối.'],
      ['Rxa7', '', 'Give the rook for the last pawn.', 'Đổi Xe lấy con Tốt cuối.', 'Bare kings: draw.', 'Chỉ còn hai Vua: hòa.'],
    ],
    takeaway: ['Win the rook first, then remember you only need to remove the last pawn.', 'Ăn Xe trước, rồi nhớ rằng chỉ cần loại nốt con Tốt cuối là hòa.'],
  },
  'philidor-check-from-behind': {
    rows: [
      ['Rf1+', 'Ke5', 'The pawn is on e6, so the king has no shelter: check from behind.', 'Tốt đã ở e6 nên Vua hết chỗ trú: chiếu từ phía sau.', 'White threatened Rh8 mate, so a quiet move would lose.', 'Trắng đang dọa Rh8 chiếu hết nên đi êm là thua.'],
      ['Re1+', 'Kd6', 'Follow the king.', 'Bám theo Vua.', 'It tries the other side.', 'Vua thử sang phía kia.'],
      ['Rd1+', '', 'Check again.', 'Chiếu tiếp.', 'The king can hide only by leaving the pawn. Draw.', 'Muốn tránh chiếu, Vua phải bỏ Tốt. Hòa.'],
    ],
    takeaway: ['Checks work from a distance: at least three ranks between your rook and the king.', 'Chiếu chỉ hiệu quả khi ở xa: Xe cách Vua ít nhất ba hàng.'],
  },
  'rook-in-front-of-a-pawn': {
    rows: [
      ['Ra1+', 'Kd2', 'Stay behind the a-pawn and use the time to check.', 'Ở sau Tốt a và tranh thủ chiếu.', 'White’s rook on a8 has no useful move.', 'Xe Trắng ở a8 không có nước nào hay.'],
      ['Ra2+', 'Kc3', 'Check again.', 'Chiếu tiếp.', 'The king walks toward the pawn.', 'Vua Trắng đi về phía Tốt.'],
      ['Ra1', 'Kb4', 'Stay behind the pawn.', 'Vẫn ở sau Tốt.', 'If the king reaches b7 or b6, you check it away along the b-file.', 'Khi Vua tới b6 hay b7, bạn chiếu đuổi đi dọc cột b.'],
      ['Kh7', '', 'Wait only on g7 and h7.', 'Chỉ đi chờ ở g7 và h7.', 'On any other square White has a trick: for example Kf7 allows Rh8! and Rxa7 Rh7+.', 'Ở ô khác Trắng có mẹo: chẳng hạn Kf7 thì Rh8! rồi Rxa7 Rh7+ ăn Xe.'],
    ],
    takeaway: ['King on g7 or h7, rook behind the pawn: a draw you can hold with your eyes closed.', 'Vua ở g7 hoặc h7, Xe sau Tốt: thế hòa cầm rất dễ.'],
  },
  'guard-the-pawn-from-the-side': {
    rows: [
      ['Rc4', 'Kf7', 'Guard a4 from the side: the rook also shields your king.', 'Giữ a4 từ bên hông: Xe còn che cho Vua.', 'Black blocks the f-pawn.', 'Đen chặn Tốt f.'],
      ['Ke5', 'Ra2', 'Your king is free: go forward.', 'Vua đã rảnh: tiến lên.', 'Black can only wait.', 'Đen chỉ biết chờ.'],
      ['Rc7+', 'Kf8', 'Switch to attack.', 'Chuyển sang tấn công.', 'The king is pushed to the last rank.', 'Vua Đen bị đẩy về hàng cuối.'],
      ['Ke6', '', 'Threaten Rc8 mate.', 'Dọa Rc8 chiếu hết.', 'The a-pawn no longer matters: the attack wins.', 'Tốt a không còn quan trọng: đòn tấn công quyết định.'],
    ],
    takeaway: ['A rook guards from the side so that the king can work.', 'Xe giữ Tốt từ bên hông để Vua được rảnh tay.'],
  },
  'rook-behind-the-passed-pawn': {
    rows: [
      ['Rd1', 'Rb8', 'Rooks belong behind passed pawns, your own included.', 'Xe phải đứng sau Tốt thông, kể cả Tốt mình.', 'd6 is safe and wants to move.', 'd6 an toàn và sẵn sàng tiến.'],
      ['d7', 'Rd8', 'Push: each step gives your rook more room.', 'Đẩy: mỗi bước Tốt đi, Xe càng rộng đường.', 'Black’s rook is now only a blocker.', 'Xe Đen giờ chỉ là quân chặn.'],
      ['b5', 'Kb7', 'Start the second pawn.', 'Khởi động Tốt thứ hai.', 'Black’s king has to stop it.', 'Vua Đen phải lo con này.'],
      ['Kf4', '', 'And your king joins.', 'Và Vua Trắng nhập cuộc.', 'It walks to e7 and wins the rook.', 'Vua đi tới e7 là ăn được Xe.'],
    ],
    takeaway: ['Behind the pawn your rook gains space with each push, and the enemy rook loses it.', 'Đứng sau Tốt, Xe mình rộng dần theo mỗi bước tiến, còn Xe đối phương hẹp dần.'],
  },
  'win-the-far-pawn': {
    rows: [
      ['Rd5', 'g5+', 'Attack the dangerous d-pawn; the king watches the g-pawn.', 'Đánh con Tốt d nguy hiểm; Vua lo Tốt g.', 'White gives the g-pawn to win time.', 'Trắng thí Tốt g để tranh thủ.'],
      ['Kxg5', 'Rf8', 'Take it.', 'Ăn.', 'The rook on f4 was attacked too.', 'Xe f4 cũng đang bị đánh.'],
      ['Rxd6', '', 'And take the last pawn.', 'Rồi ăn nốt con cuối.', 'Rook against rook: draw.', 'Xe chống Xe: hòa.'],
    ],
    takeaway: ['Share the work: rook against the far pawn, king against the near one.', 'Chia việc: Xe lo Tốt xa, Vua lo Tốt gần.'],
  },
  'f-and-h-pawns': {
    rows: [
      ['Kg7', 'f5', 'Stand in front of both pawns.', 'Đứng trước cả hai Tốt.', 'On g7 the king can go to f6, h6 or back.', 'Ở g7, Vua có thể tới f6, h6 hoặc lùi.'],
      ['Ra2', 'h6+', 'Keep the rook far away, ready to check from the side or behind.', 'Giữ Xe ở xa, sẵn sàng chiếu ngang hoặc từ sau.', 'White offers the h-pawn to break in.', 'Trắng thí Tốt h để đột phá.'],
      ['Kf6', '', 'Block the f-pawn instead of grabbing h6.', 'Chặn Tốt f thay vì tham ăn h6.', 'f5 is stopped and attacked. White cannot make progress.', 'f5 vừa bị chặn vừa bị đánh. Trắng không tiến được.'],
    ],
    takeaway: ['Against f- and h-pawns: king on g7 or f6, rook at a distance, never on the last rank.', 'Trước Tốt f và h: Vua ở g7 hoặc f6, Xe ở xa, đừng co về hàng cuối.'],
  },
};
