import { buildGuide, type GuidedLesson, type Script } from '@/lib/lessons/guided';
import type { TacticId } from './types';

export interface TacticGuide extends Script {
  fen: string;
  /** What on the board tells you to look for this tactic. */
  spot: [string, string];
  /** What usually goes wrong with it. */
  mistake: [string, string];
}

/** One played lesson per tactic: the smallest positions in which the idea can be seen whole. */
export const TACTIC_GUIDES: Record<TacticId, TacticGuide> = {
  pin: {
    fen: '4k3/p2q1ppp/8/8/8/2N5/PPB2PPP/6K1 w - - 0 1',
    spot: ['A king or queen with one of its own pieces in front of it on a file, rank or diagonal.', 'Vua hoặc Hậu đối phương có một quân của chính nó đứng chắn trên cùng cột, hàng hay đường chéo.'],
    mistake: ['Taking the pinned piece at once. It cannot run, so attack it again first, best of all with a pawn.', 'Ăn quân bị giằng ngay. Nó không chạy được, nên hãy tấn công thêm trước, tốt nhất là bằng Tốt.'],
    rows: [
      ['Ba4', 'Qxa4', 'Queen d7 and king e8 stand on one diagonal. Put the bishop on it, on a square your knight protects.', 'Hậu d7 và Vua e8 nằm trên một đường chéo. Đặt Tượng vào đường đó, ở ô được Mã bảo vệ.', 'The queen may not leave the diagonal, because the king would be in check. All it can do is take the bishop.', 'Hậu không được rời đường chéo vì Vua sẽ bị chiếu. Nó chỉ còn cách ăn Tượng.'],
      ['Nxa4', '', 'Take back with the knight.', 'Ăn lại bằng Mã.', 'A bishop for a queen. This is an absolute pin: the king is behind, so moving away is illegal.', 'Đổi Tượng lấy Hậu. Đây là giằng tuyệt đối: Vua ở phía sau nên rời đi là phạm luật.'],
      ['4k3/pp3ppp/2n5/1B6/3P4/8/PP3PPP/6K1 w - - 0 1', 'The pin is already there: knight c6 cannot move because of the king on e8. Now use it.', 'Quân đã bị giằng sẵn: Mã c6 không đi được vì Vua ở e8. Giờ là lúc khai thác.'],
      ['d5', 'a6', 'Bishop takes knight only trades. Attack the pinned knight with a pawn.', 'Tượng ăn Mã chỉ là đổi quân. Hãy tấn công Mã đang bị giằng bằng Tốt.', 'The knight must stand and wait. Black hits your bishop in return.', 'Mã phải đứng yên chịu trận. Đen đánh trả vào Tượng.'],
      ['dxc6', 'axb5', 'Take the knight, and let the bishop go.', 'Ăn Mã, mặc kệ Tượng.', 'Black has taken the bishop, but your pawn is now two steps from queening.', 'Đen ăn Tượng, nhưng Tốt mình chỉ còn cách ô phong cấp hai bước.'],
      ['cxb7', '', 'Go on with the pawn.', 'Tiến tiếp bằng Tốt.', 'The king on e8 is too far from b8. The pawn queens.', 'Vua e8 không kịp tới b8. Tốt sẽ phong Hậu.'],
    ],
    takeaway: ['A pinned piece is a fixed target. Pin it, then add an attacker that is worth less than it.', 'Quân bị giằng là mục tiêu cố định. Giằng xong, hãy thêm quân tấn công có giá trị thấp hơn nó.'],
  },
  skewer: {
    fen: '5k1q/5pp1/8/8/8/8/5PPP/R5K1 w - - 0 1',
    spot: ['The king or queen stands in line with another piece, and the big one is in front.', 'Vua hoặc Hậu đứng thẳng hàng với một quân khác, và quân to ở phía trước.'],
    mistake: ['Checking from a square where the king can take you or stay on the line. Check from far away.', 'Chiếu từ ô mà Vua ăn được mình hoặc vẫn che được. Hãy chiếu từ xa.'],
    rows: [
      ['Ra8+', 'Ke7', 'King f8 and queen h8 share the back rank. Check along it.', 'Vua f8 và Hậu h8 cùng ở hàng cuối. Chiếu dọc theo hàng đó.', 'The king has to step off the rank, and the queen behind it is left alone.', 'Vua buộc phải rời hàng, để lại Hậu phía sau không ai che.'],
      ['Rxh8', '', 'Take what stood behind.', 'Ăn quân phía sau.', 'A skewer is a pin turned round: the more valuable piece is in front and has to move.', 'Xiên là giằng đảo ngược: quân giá trị hơn đứng trước và phải chạy.'],
      ['q7/5p2/8/3k4/8/6PP/5P2/5BK1 w - - 0 1', 'The same idea on a diagonal. King d5 and queen a8 are both on the long one.', 'Cùng ý tưởng trên đường chéo. Vua d5 và Hậu a8 đều nằm trên đường chéo dài.'],
      ['Bg2+', 'Kd6', 'Find the square from which the bishop sees both.', 'Tìm ô mà Tượng nhìn thấy cả hai.', 'Whichever way the king goes, the diagonal opens.', 'Vua chạy hướng nào thì đường chéo cũng mở ra.'],
      ['Bxa8', '', 'Collect the queen.', 'Ăn Hậu.', 'The bishop did it all from g2, out of the king’s reach.', 'Tượng làm tất cả từ g2, ngoài tầm với của Vua.'],
    ],
    takeaway: ['Look along the lines of your rook, bishop and queen: king in front, piece behind, check.', 'Nhìn dọc các đường của Xe, Tượng, Hậu: Vua ở trước, quân ở sau thì chiếu.'],
  },
  fork: {
    fen: '3q3k/6pp/8/4N3/8/8/5PPP/6K1 w - - 0 1',
    spot: ['Two enemy pieces on squares of the same colour within a knight’s reach, or two pieces side by side in front of a pawn.', 'Hai quân đối phương ở ô cùng màu trong tầm Mã, hoặc hai quân đứng cách một cột trước mặt Tốt.'],
    mistake: ['Jumping in before checking who can take the forking piece.', 'Nhảy vào bắt đôi mà chưa xem ai ăn được quân của mình.'],
    rows: [
      ['Nf7+', 'Kg8', 'King h8 and queen d8. Look for one square from which the knight hits both.', 'Vua h8 và Hậu d8. Tìm một ô mà Mã đánh trúng cả hai.', 'A check has to be answered first, so the queen has no time to leave.', 'Chiếu thì phải đỡ trước, nên Hậu không có thời gian chạy.'],
      ['Nxd8', '', 'Take the queen.', 'Ăn Hậu.', 'With check, a fork cannot be ignored. That is why king forks are the strongest.', 'Bắt đôi kèm chiếu thì không thể lờ đi. Vì vậy bắt đôi có Vua là mạnh nhất.'],
      ['6k1/5ppp/8/2b1n3/8/4P3/3P1PPP/R5K1 w - - 0 1', 'Any piece can fork, even a pawn. Bishop c5 and knight e5 stand one file apart.', 'Quân nào cũng bắt đôi được, kể cả Tốt. Tượng c5 và Mã e5 đứng cách nhau một cột.'],
      ['d4', 'Bd6', 'Step between them with the pawn. The e3-pawn protects it.', 'Đẩy Tốt vào giữa. Tốt e3 bảo vệ nó.', 'Two pieces hang to one pawn. Black can save just one.', 'Hai quân cùng bị một Tốt dọa ăn. Đen chỉ cứu được một.'],
      ['dxe5', '', 'Take the other one.', 'Ăn quân còn lại.', 'A piece for a pawn. The cheaper the forking piece, the harder it is to answer.', 'Được một quân nhẹ, cùng lắm mất một Tốt. Quân bắt đôi càng rẻ thì đối phương càng khó đỡ.'],
    ],
    takeaway: ['One move, two targets. Start with the checks, then ask what else that piece attacks.', 'Một nước, hai mục tiêu. Xem các nước chiếu trước, rồi hỏi quân đó còn đánh vào đâu nữa.'],
  },
  'discovered-attacks': {
    fen: '3q2k1/5ppp/8/8/8/3B4/5PPP/3R2K1 w - - 0 1',
    spot: ['Your own piece stands between your rook, bishop or queen and an enemy target.', 'Quân của chính bạn đứng chắn giữa Xe, Tượng hoặc Hậu của bạn và mục tiêu.'],
    mistake: ['Moving the front piece to a quiet square. It must make a threat of its own, or the target just walks away.', 'Rút quân chắn tới một ô hiền lành. Nó phải tạo thêm một mối đe dọa, không thì mục tiêu chỉ việc chạy.'],
    rows: [
      ['Bxh7+', 'Kxh7', 'Bishop d3 hides your rook from the queen on d8. Move it with check.', 'Tượng d3 đang che Xe của bạn khỏi Hậu d8. Rút nó đi kèm nước chiếu.', 'Two attacks in one move: the bishop checks and the rook now sees the queen.', 'Hai đòn trong một nước: Tượng chiếu, còn Xe đã nhìn thấy Hậu.'],
      ['Rxd8', '', 'The king dealt with the check. Take the queen.', 'Vua đã lo đỡ chiếu. Ăn Hậu.', 'The bishop was only the curtain, so giving it up is fine.', 'Tượng chỉ là tấm rèm, bỏ nó không sao cả.'],
      ['4k3/5pp1/q6p/8/4N3/8/PP3PPP/4R1K1 w - - 0 1', 'Now the piece behind gives the check. Rook e1 looks at king e8 through the knight.', 'Lần này quân phía sau mới là quân chiếu. Xe e1 nhìn Vua e8 xuyên qua Mã.'],
      ['Nc5+', 'Kf8', 'The knight may go anywhere for free. Pick the square that attacks the queen.', 'Mã được đi đâu tùy ý. Chọn ô đánh vào Hậu.', 'The rook checks, so Black has no time for the queen.', 'Xe đang chiếu nên Đen không kịp cứu Hậu.'],
      ['Nxa6', '', 'Take it.', 'Ăn Hậu.', 'A discovered check gives the front piece a free move. Use it on the biggest target.', 'Chiếu mở cho quân đứng trước một nước đi miễn phí. Hãy dùng vào mục tiêu lớn nhất.'],
    ],
    takeaway: ['Find the piece in the way, then the move that makes it dangerous too.', 'Tìm quân đang chắn đường, rồi tìm nước khiến chính nó cũng nguy hiểm.'],
  },
  'double-check': {
    fen: '5rk1/5Npp/8/8/8/1Q6/6PP/6K1 w - - 0 1',
    spot: ['A discovered check in which the front piece can check as well.', 'Có chiếu mở, và quân đứng trước cũng chiếu được.'],
    mistake: ['Counting defenders. Against a double check neither a capture nor a block helps: only the king’s squares matter.', 'Ngồi đếm quân phòng thủ. Với chiếu kép, ăn quân hay chắn đều vô ích: chỉ cần xem Vua còn ô nào.'],
    rows: [
      ['Nh6+', 'Kh8', 'Your queen checks through f7 once the knight leaves. Let the knight check too.', 'Mã rời f7 thì Hậu chiếu. Hãy để Mã cùng chiếu luôn.', 'The pawn may not take on h6, because the queen is still checking. The king must move.', 'Tốt không được ăn h6 vì Hậu vẫn đang chiếu. Vua buộc phải đi.'],
      ['Qg8+', 'Rxg8', 'Now force the rook next to its king.', 'Giờ ép Xe phải đứng cạnh Vua.', 'The knight protects g8, so only the rook can take.', 'Mã bảo vệ g8 nên chỉ Xe ăn được.'],
      ['Nf7#', '', 'The king has no square left.', 'Vua không còn ô nào.', 'Smothered mate: Black’s own rook and pawns are the walls.', 'Chiếu hết ngạt: chính Xe và Tốt của Đen làm tường nhốt Vua.'],
      ['rnb1kb1r/pp3ppp/2p5/4q3/4n3/3Q4/PPPB1PPP/2KR1BNR w kq - 0 9', 'Réti against Tartakower, 1910. White gives up the queen for one double check.', 'Réti gặp Tartakower năm 1910. Trắng bỏ Hậu chỉ để đổi lấy một nước chiếu kép.'],
      ['Qd8+', 'Kxd8', 'Pull the king onto the d-file, in front of your bishop and rook.', 'Kéo Vua vào cột d, trước mặt Tượng và Xe.', 'The king has to take. Now bishop d2 hides the rook.', 'Vua buộc phải ăn. Giờ Tượng d2 đang che Xe d1.'],
      ['Bg5+', 'Kc7', 'The bishop leaves with check, and the rook checks too.', 'Tượng rời đi kèm chiếu, Xe cũng chiếu.', 'Two checks at once. Ke8 would allow Rd8 mate, so it runs to c7.', 'Hai nước chiếu cùng lúc. Nếu Ke8 thì Rd8 chiếu hết, nên Vua chạy c7.'],
      ['Bd8#', '', 'Finish on the same diagonal.', 'Kết thúc bằng Tượng.', 'The rook guards the bishop and Black’s own pieces block the way out.', 'Xe bảo vệ Tượng, còn quân Đen tự chặn đường thoát.'],
    ],
    takeaway: ['A double check forces the king to move. It is worth a big sacrifice when that king has few squares.', 'Chiếu kép buộc Vua phải đi. Khi Vua ít ô chạy, rất đáng để thí quân lấy nó.'],
  },
  'overloaded-pieces': {
    fen: '3r2k1/5ppp/8/3n4/8/8/5PPP/3RR1K1 w - - 0 1',
    spot: ['One enemy piece guards two things, for example a piece and the back rank.', 'Một quân đối phương phải giữ hai thứ, ví dụ một quân và hàng cuối.'],
    mistake: ['Attacking the overloaded piece itself. Take one of the things it guards instead.', 'Đi tấn công chính quân quá tải. Hãy ăn một trong hai thứ nó đang giữ.'],
    rows: [
      ['Rxd5', 'Rxd5', 'Rook d8 guards the knight and the back rank. Ask it to do one of the two jobs.', 'Xe d8 vừa giữ Mã vừa giữ hàng cuối. Bắt nó chọn một việc.', 'It took back on d5, so nobody watches e8.', 'Nó ăn lại ở d5, vậy là không ai canh e8.'],
      ['Re8#', '', 'Go to the back rank.', 'Vào hàng cuối.', 'Mate. If Black does not take back, you are simply a knight up.', 'Chiếu hết. Nếu Đen không ăn lại thì bạn hơn hẳn một Mã.'],
      ['3r2k1/pp2qppp/8/2b5/8/5N1P/PPQ2PP1/3R2K1 w - - 0 1', 'Queen e7 protects both rook d8 and bishop c5.', 'Hậu e7 bảo vệ cả Xe d8 lẫn Tượng c5.'],
      ['Rxd8+', 'Qxd8', 'Trade on the square it must recapture on.', 'Đổi quân ở ô mà nó buộc phải ăn lại.', 'The queen has moved to d8 and let go of c5.', 'Hậu đã sang d8 và bỏ rơi c5.'],
      ['Qxc5', '', 'Take what it left.', 'Ăn quân bị bỏ lại.', 'An even trade won a bishop, because one guard had two jobs.', 'Đổi ngang mà lời một Tượng, vì một quân gác phải làm hai việc.'],
    ],
    takeaway: ['Name each defender’s jobs. If one has two, make it do the first and collect the second.', 'Gọi tên việc của từng quân phòng thủ. Quân nào có hai việc, bắt nó làm việc thứ nhất rồi lấy việc thứ hai.'],
  },
  zwischenzug: {
    fen: '3r2k1/pp3pp1/7p/8/8/2b5/PPP2PPP/3R2K1 w - - 0 1',
    spot: ['You are about to recapture on autopilot. Before you do, is there a check or a bigger threat?', 'Bạn sắp ăn lại theo phản xạ. Khoan, có nước chiếu hay đòn dọa nào lớn hơn không?'],
    mistake: ['Recapturing at once because “that is what comes next”.', 'Ăn lại ngay vì nghĩ “đương nhiên phải thế”.'],
    rows: [
      ['Rxd8+', 'Kh7', 'Black has just taken a knight on c3. Taking back at once allows Rxd1 mate. Look for a check first.', 'Đen vừa ăn Mã ở c3. Ăn lại ngay thì dính Rxd1 chiếu hết. Tìm nước chiếu trước đã.', 'The rook is gone with check, and the bishop on c3 has not run anywhere.', 'Ăn được Xe kèm chiếu, còn Tượng c3 vẫn chưa kịp chạy.'],
      ['bxc3', '', 'Now recapture.', 'Bây giờ mới ăn lại.', 'The same capture, one move later, is worth a whole rook more.', 'Vẫn nước ăn đó, chậm một nhịp mà lời thêm cả một Xe.'],
      ['r5k1/5ppp/8/2p5/3Q4/2n5/PPP2PPP/R5K1 b - - 0 1', 'Now play Black. White has just taken your queen on d4, and your knight on c3 hangs as well.', 'Giờ cầm Đen. Trắng vừa ăn Hậu của bạn ở d4, và Mã c3 cũng đang bị dọa.'],
      ['Ne2+', 'Kf1', 'If you take back with the pawn, White takes the knight. Give a check first.', 'Nếu ăn lại bằng Tốt, Trắng sẽ ăn Mã. Hãy chiếu trước.', 'The knight left the attacked square with check and now looks at d4 too.', 'Mã vừa rời ô bị dọa kèm chiếu, vừa nhìn vào d4.'],
      ['Nxd4', '', 'Now take the queen.', 'Giờ mới ăn Hậu.', 'You have the queen back and kept the knight.', 'Lấy lại được Hậu mà vẫn giữ được Mã.'],
    ],
    takeaway: ['Before every recapture look for a check, a capture or a threat that cannot wait.', 'Trước mỗi lần ăn lại, tìm xem có nước chiếu, nước ăn hay đòn dọa nào không thể chờ.'],
  },
  'x-ray': {
    fen: '3r2k1/5ppp/8/Q2r4/8/8/5PPP/3R2K1 w - - 0 1',
    spot: ['Your rook, bishop or queen looks at an enemy piece, and what you want is right behind it on the same line.', 'Xe, Tượng hoặc Hậu của bạn nhìn vào một quân đối phương, và thứ bạn cần nằm ngay sau nó trên cùng đường.'],
    mistake: ['Counting only the pieces that attack a square directly. The one behind counts as well.', 'Chỉ đếm quân tấn công trực tiếp vào ô. Quân đứng phía sau cũng phải tính.'],
    rows: [
      ['Qxd8+', 'Rxd8', 'Your rook on d1 sees d8 through the black rook on d5. Give the queen on d8.', 'Xe d1 nhìn tới d8 xuyên qua Xe Đen ở d5. Bỏ Hậu ở d8.', 'To take back, the rook had to leave d5, and it opened the file for you.', 'Để ăn lại, Xe Đen phải rời d5 và tự mở cột cho bạn.'],
      ['Rxd8#', '', 'The hidden attacker arrives.', 'Quân tấn công ẩn xuất hiện.', 'Mate. The rook was attacking d8 all along, through an enemy piece.', 'Chiếu hết. Xe đã tấn công d8 từ đầu, xuyên qua một quân địch.'],
      ['3r2k1/3r1ppp/8/8/8/8/3R1PPP/3R2K1 w - - 0 1', 'Two rooks behind each other work the same way. Count attackers and defenders of d7.', 'Hai Xe chồng nhau cũng vậy. Đếm số quân đánh và số quân giữ ô d7.'],
      ['Rxd7', 'Rxd7', 'Two attackers against one real defender.', 'Hai quân đánh, một quân giữ.', 'Black took back, and rook d1 is still looking at d7.', 'Đen ăn lại, và Xe d1 vẫn nhìn thẳng vào d7.'],
      ['Rxd7', '', 'The rook behind takes last.', 'Xe phía sau ăn cuối cùng.', 'You won a rook, and Rd8 mate comes next.', 'Bạn lời một Xe, nước sau là Rd8 chiếu hết.'],
    ],
    takeaway: ['A line does not end at the first piece. See what stands behind it.', 'Một đường không dừng ở quân đầu tiên. Hãy nhìn cả thứ đứng sau nó.'],
  },
  zugzwang: {
    fen: '3k4/8/3PK3/8/8/8/8/8 w - - 0 1',
    spot: ['Few pieces are left and the enemy king or its last guard is already on its best square.', 'Còn ít quân, và Vua hoặc quân gác cuối cùng của đối phương đã đứng ở ô tốt nhất.'],
    mistake: ['Making a threat when a quiet waiting move wins. Let the other side spoil its own position.', 'Cố tạo đòn dọa trong khi chỉ cần một nước chờ. Hãy để đối phương tự phá thế của mình.'],
    rows: [
      ['d7', 'Kc7', 'Push without check, so that Black has to move.', 'Đẩy Tốt mà không chiếu, để Đen buộc phải đi.', 'The king would love to stay on d8. The only legal move leaves it.', 'Vua rất muốn đứng yên ở d8. Nhưng nước hợp lệ duy nhất là phải rời đi.'],
      ['Ke7', 'Kc6', 'Take the square it gave up.', 'Chiếm ô nó vừa bỏ.', 'You guard d8 now.', 'Giờ bạn kiểm soát d8.'],
      ['d8=Q', '', 'Promote.', 'Phong cấp.', 'If Black could have passed, this was a draw. The duty to move lost it.', 'Nếu Đen được bỏ lượt thì đã hòa. Chính việc buộc phải đi làm họ thua.'],
      ['7k/8/5K2/8/8/8/8/6R1 w - - 0 1', 'The same weapon gives mate. King h8 is on the edge and the g-file is closed.', 'Cùng vũ khí đó để chiếu hết. Vua h8 ở mép bàn cờ và cột g đã bị khóa.'],
      ['Kf7', 'Kh7', 'No check. Just take away g8 and wait.', 'Không cần chiếu. Chỉ lấy mất ô g8 rồi chờ.', 'One legal move is left, and it is a bad one.', 'Chỉ còn một nước hợp lệ, và đó là nước tệ.'],
      ['Rh1#', '', 'Now the check decides.', 'Giờ mới chiếu.', 'Mate, with the kings facing each other.', 'Chiếu hết khi hai Vua đứng đối diện.'],
    ],
    takeaway: ['Ask: if it were their move now, would they be happy? If not, find a move that changes nothing.', 'Tự hỏi: nếu bây giờ tới lượt họ, họ có vui không? Nếu không, hãy tìm một nước không thay đổi gì.'],
  },
  interference: {
    fen: '3r2k1/5ppp/8/3NP3/7q/8/5PPP/R2R2K1 w - - 0 1',
    spot: ['A far-away rook, bishop or queen guards the key square along a line you can block.', 'Một Xe, Tượng hoặc Hậu ở xa đang giữ ô then chốt theo một đường mà bạn chặn được.'],
    mistake: ['Blocking with a piece that can be taken for free. The blocker needs protection or its own threat.', 'Chặn bằng quân bị ăn không. Quân chặn phải được bảo vệ hoặc tự nó có đòn dọa.'],
    rows: [
      ['Nf6+', 'gxf6', 'Queen h4 protects rook d8 along the diagonal. Put a piece on that diagonal, with check.', 'Hậu h4 giữ Xe d8 theo đường chéo. Chen một quân vào đường chéo đó, kèm chiếu.', 'Black took the knight, but now its own pawn stands on f6 and the queen still cannot see d8.', 'Đen ăn Mã, nhưng giờ Tốt của chính nó đứng ở f6 và Hậu vẫn không nhìn thấy d8.'],
      ['Rxd8+', 'Kg7', 'The rook is alone.', 'Xe không còn ai giữ.', 'A knight for a rook, and the check gives Black no time.', 'Đổi Mã lấy Xe, lại kèm chiếu nên Đen không kịp làm gì.'],
      ['exf6+', '', 'Go on with the pawn.', 'Tiếp tục bằng Tốt.', 'Whether the king or the queen takes the pawn, you have two rooks against an open king.', 'Đen ăn Tốt bằng Vua hay Hậu thì bạn vẫn còn hai Xe và một Vua hở để tấn công.'],
    ],
    takeaway: ['When one long-range piece holds everything, do not chase it. Cut its line.', 'Khi một quân tầm xa giữ tất cả, đừng đuổi nó. Hãy cắt đường của nó.'],
  },
  'greek-gift': {
    fen: 'rnbq1rk1/pppn1ppp/4p3/3pP3/1b1P4/2NB1N2/PPP2PPP/R1BQK2R w KQ - 0 1',
    spot: ['Bishop on d3, knight ready for g5, queen ready for h5, a pawn on e5, and no black knight on f6.', 'Tượng ở d3, Mã sẵn sàng lên g5, Hậu sẵn sàng ra h5, Tốt ở e5 và Đen không có Mã ở f6.'],
    mistake: ['Sacrificing when Black can answer with a piece on f5, f6 or h6. Check those squares first.', 'Thí Tượng khi Đen còn đỡ được bằng quân ở f5, f6 hoặc h6. Kiểm tra các ô đó trước.'],
    rows: [
      ['Bxh7+', 'Kxh7', 'No knight on f6, so only the king guards h7. Drag it out.', 'Không có Mã ở f6 nên chỉ Vua giữ h7. Lôi nó ra.', 'The bishop is the price for the open h-file.', 'Tượng là cái giá để mở cột h.'],
      ['Ng5+', 'Kg8', 'Bring the knight with check. Bishop c1 protects it.', 'Đưa Mã vào kèm chiếu. Tượng c1 bảo vệ nó.', 'The road from d1 to h5 is open now. Going to g6 would be even worse for the king.', 'Đường d1 tới h5 đã mở. Vua lên g6 còn nguy hơn.'],
      ['Qh5', 'Re8', 'Threaten mate on h7.', 'Dọa chiếu hết ở h7.', 'Black clears f8 so that the king can run.', 'Đen dọn ô f8 cho Vua chạy.'],
      ['Qxf7+', 'Kh8', 'Take f7 first: it is the king’s guard.', 'Ăn f7 trước: đó là lá chắn của Vua.', 'With check, so Black gets no breathing space.', 'Kèm chiếu nên Đen không kịp thở.'],
      ['Qh5+', 'Kg8', 'Back to the h-file.', 'Quay lại cột h.', 'The pawn on f7 is gone, and e7 is now covered less well.', 'Tốt f7 đã mất, đường chạy của Vua trống trải hơn.'],
      ['Qh7+', 'Kf8', 'Drive it along the back rank.', 'Đuổi dọc hàng cuối.', 'Only one square.', 'Chỉ còn một ô.'],
      ['Qh8+', 'Ke7', 'Once more.', 'Thêm một lần nữa.', 'The king comes out in front of its own pieces.', 'Vua bị lôi ra trước mặt quân mình.'],
      ['Qxg7#', '', 'Close the net.', 'Khép lưới.', 'Pawn e5 and knight g5 take the last squares.', 'Tốt e5 và Mã g5 giữ nốt các ô còn lại.'],
    ],
    takeaway: ['Bxh7, Ng5, Qh5: always in this order. Count the defenders of h7 before you start.', 'Bxh7, Ng5, Qh5: luôn theo thứ tự này. Đếm quân giữ h7 trước khi bắt đầu.'],
  },
  deflection: {
    fen: '5qk1/5pp1/8/8/8/Q7/5PP1/6KR w - - 0 1',
    spot: ['One piece, often the king or queen, is the only guard of something important.', 'Chỉ một quân, thường là Vua hoặc Hậu, đang giữ thứ quan trọng.'],
    mistake: ['Offering a sacrifice that can be declined. The best ones come with check or a capture.', 'Thí một quân mà đối phương có quyền từ chối. Tốt nhất là thí kèm chiếu hoặc kèm nước ăn.'],
    rows: [
      ['Rh8+', 'Kxh8', 'Only the king protects queen f8. Pull it away.', 'Chỉ có Vua bảo vệ Hậu f8. Kéo nó đi.', 'It is check and there is no other move. The king has left its queen.', 'Bị chiếu nên không còn nước nào khác. Vua đã bỏ Hậu.'],
      ['Qxf8+', '', 'Take the queen with check.', 'Ăn Hậu kèm chiếu.', 'A rook for a queen. Trading queens at once would only have kept the balance you had.', 'Đổi Xe lấy Hậu. Nếu đổi Hậu ngay thì chẳng lời thêm gì.'],
      ['6k1/1b1q1ppp/8/8/8/1Q6/5PPP/4R1K1 w - - 0 1', 'Now the guard is a queen: d7 protects bishop b7 and keeps Re8 mate away.', 'Lần này quân gác là Hậu: d7 vừa giữ Tượng b7 vừa chặn Re8 chiếu hết.'],
      ['Qxb7', 'Qxb7', 'Offer your queen on b7.', 'Bỏ Hậu ở b7.', 'Black accepted, and e8 is free. Declining would cost just the bishop.', 'Đen nhận, và e8 bị bỏ trống. Nếu từ chối thì chỉ mất Tượng.'],
      ['Re8#', '', 'Into the empty square.', 'Vào ô trống.', 'Mate on the back rank.', 'Chiếu hết ở hàng cuối.'],
    ],
    takeaway: ['Find the one guard, then a move it cannot ignore somewhere else.', 'Tìm quân gác duy nhất, rồi tìm một nước ở chỗ khác mà nó không thể lờ đi.'],
  },
  attraction: {
    fen: '3q2k1/5pp1/8/4N3/8/8/5PP1/6KR w - - 0 1',
    spot: ['A fork, pin or mate would work if only the king or queen stood one square further.', 'Đòn bắt đôi, giằng hay chiếu hết sẽ ăn, chỉ cần Vua hoặc Hậu đứng lệch đi một ô.'],
    mistake: ['Forgetting the follow-up. See the second move before you give the first piece.', 'Quên mất đòn tiếp theo. Phải thấy nước thứ hai trước khi bỏ quân thứ nhất.'],
    rows: [
      ['Rh8+', 'Kxh8', 'With the king on h8, Nxf7 would fork it and the queen. Bring it there.', 'Nếu Vua ở h8 thì Nxf7 bắt đôi Vua và Hậu. Vậy hãy kéo nó tới đó.', 'The king had to take, and now stands on the wrong square.', 'Vua buộc phải ăn, và giờ đứng nhầm chỗ.'],
      ['Nxf7+', 'Kg8', 'Fork.', 'Bắt đôi.', 'The king stepped away from f7’s defence too, so the knight is safe.', 'Vua cũng không còn giữ f7 nên Mã an toàn.'],
      ['Nxd8', '', 'Take the queen.', 'Ăn Hậu.', 'You gave a rook and got a queen and a pawn.', 'Bạn bỏ một Xe, lấy về Hậu và một Tốt.'],
    ],
    takeaway: ['Deflection pulls a piece away from a job. Attraction pulls it onto a bad square.', 'Đánh lạc hướng kéo quân rời nhiệm vụ. Thu hút kéo quân vào ô xấu.'],
  },
  'under-promotion': {
    fen: '8/2q1P1k1/8/8/8/8/5PPP/6K1 w - - 0 1',
    spot: ['Your pawn is about to queen, and a new queen would either be stalemate or miss a knight fork.', 'Tốt sắp phong cấp, mà phong Hậu thì hoặc hết nước đi (hòa) hoặc bỏ lỡ đòn bắt đôi bằng Mã.'],
    mistake: ['Promoting to a queen without looking. Two seconds are enough: is it stalemate? Is there a knight check?', 'Phong Hậu theo phản xạ. Dành hai giây xem: có hết nước đi không? Có chiếu bằng Mã không?'],
    rows: [
      ['e8=N+', 'Kf7', 'A queen on e8 leaves Black’s queen alive. A knight there attacks g7 and c7 together.', 'Phong Hậu ở e8 thì Hậu Đen vẫn sống. Phong Mã thì đánh cùng lúc g7 và c7.', 'The king is in check and the queen must wait.', 'Vua bị chiếu nên Hậu đành chờ.'],
      ['Nxc7', '', 'Take the queen.', 'Ăn Hậu.', 'The new knight has already done its work.', 'Con Mã mới đã làm xong việc.'],
      ['8/k1P5/2K5/8/8/8/8/8 w - - 0 1', 'The other reason: stalemate. If you queen on c8, king a7 has no move and it is a draw.', 'Lý do còn lại: hết nước đi. Nếu phong Hậu ở c8, Vua a7 không còn nước nào và ván cờ hòa.'],
      ['c8=R', 'Ka6', 'Take a rook, which leaves a6 free.', 'Phong Xe để chừa ô a6.', 'Black has exactly one move.', 'Đen có đúng một nước đi.'],
      ['Ra8#', '', 'Finish.', 'Kết thúc.', 'Mate on the a-file. The smaller piece won the game.', 'Chiếu hết trên cột a. Quân nhỏ hơn lại thắng.'],
    ],
    takeaway: ['Queen by default, knight for a check or fork, rook to avoid stalemate.', 'Bình thường phong Hậu, phong Mã khi có chiếu hoặc bắt đôi, phong Xe để tránh hết nước đi.'],
  },
  desperado: {
    fen: '6k1/5ppp/3p4/1p2N3/2B5/8/5PPP/6K1 w - - 0 1',
    spot: ['Two of your pieces are attacked at once, so one is lost anyway.', 'Hai quân của bạn cùng bị tấn công, kiểu gì cũng mất một.'],
    mistake: ['Saving one piece and giving the other for nothing. Sell the lost one first.', 'Cứu một quân và để quân kia mất không. Hãy bán quân sắp mất trước đã.'],
    rows: [
      ['Bxf7+', 'Kf8', 'Pawns attack both your bishop and your knight. Let the bishop take something with check.', 'Hai Tốt dọa cả Tượng lẫn Mã. Để Tượng ăn một thứ gì đó kèm chiếu.', 'The bishop left the attacked square with a pawn in its hands, and the knight protects it.', 'Tượng rời ô bị dọa, lời một Tốt, và được Mã bảo vệ.'],
      ['Bb3', 'dxe5', 'Now bring the bishop home.', 'Giờ đưa Tượng về.', 'Black gets one piece, which was coming anyway. But you took a pawn first and opened the king.', 'Đen vẫn ăn được một quân như đằng nào cũng thế. Nhưng bạn đã lấy trước một Tốt và mở toang Vua Đen.'],
      ['r1b3k1/ppN2ppp/3b4/8/8/8/PP3PPP/2R3K1 w - - 0 1', 'Knight c7 is attacked by the bishop and has no good square.', 'Mã c7 bị Tượng tấn công và không có ô tốt nào để về.'],
      ['Nxa8', '', 'It is lost, so sell it as dearly as you can.', 'Đằng nào cũng mất, hãy bán nó thật đắt.', 'The rook is worth more than the knight. Whatever Black does to the knight now, you profit.', 'Xe giá trị hơn Mã. Giờ Đen có bắt lại Mã thì bạn vẫn lời.'],
    ],
    takeaway: ['A piece that is lost anyway is free to spend. Take the most you can with it, best with check.', 'Quân đằng nào cũng mất là quân tiêu miễn phí. Hãy ăn nhiều nhất có thể, tốt nhất là kèm chiếu.'],
  },
  'counter-check': {
    fen: '8/6k1/8/P7/K6q/2P5/8/3Q4 w - - 0 1',
    spot: ['You are in check, and the enemy king is open too.', 'Bạn đang bị chiếu, và Vua đối phương cũng hở.'],
    mistake: ['Running with the king by habit. First look for a block that checks back.', 'Chạy Vua theo thói quen. Hãy tìm nước chắn mà chiếu ngược lại trước.'],
    rows: [
      ['Qd4+', 'Qxd4+', 'Queen h4 checks along the fourth rank. Block on the square that also checks king g7.', 'Hậu h4 chiếu theo hàng 4. Chắn ở ô vừa đỡ vừa chiếu Vua g7.', 'Black’s attack is over in one move, and the queens come off.', 'Đòn tấn công của Đen tắt ngay, và hai Hậu bị đổi.'],
      ['cxd4', 'Kf6', 'Take back.', 'Ăn lại.', 'With queens gone only the pawns count.', 'Hết Hậu, giờ chỉ còn Tốt quyết định.'],
      ['a6', '', 'Run.', 'Chạy thôi.', 'King f6 is too far away. In queen endings the counter-check is how you reach a won pawn ending.', 'Vua f6 ở quá xa. Trong tàn cuộc Hậu, chiếu phản đòn là cách để về tàn cuộc Tốt thắng.'],
    ],
    takeaway: ['Three answers to a check: move, take, block. Look for the one that checks back.', 'Có ba cách đỡ chiếu: chạy, ăn, chắn. Tìm cách nào chiếu ngược lại được.'],
  },
  undermining: {
    fen: '6k1/5ppp/5n2/3b2B1/8/8/5PPP/3R2K1 w - - 0 1',
    spot: ['You attack something that is protected exactly once, and you can reach the protector.', 'Bạn đang đánh vào thứ chỉ được giữ đúng một lần, và với tới được quân giữ nó.'],
    mistake: ['Adding more attackers when one trade on the defender is enough.', 'Cứ thêm quân tấn công, trong khi chỉ cần đổi quân bảo vệ là xong.'],
    rows: [
      ['Bxf6', 'gxf6', 'Knight f6 is the only protector of bishop d5. Take it.', 'Mã f6 là quân duy nhất bảo vệ Tượng d5. Ăn nó.', 'An equal trade, but bishop d5 has lost its support.', 'Đổi ngang, nhưng Tượng d5 mất chỗ dựa.'],
      ['Rxd5', '', 'Collect it.', 'Ăn Tượng.', 'A whole piece won with one trade.', 'Lời cả một quân nhờ một lần đổi.'],
      ['r4rk1/5ppp/5n2/6B1/8/3Q4/2B2PPP/6K1 w - - 0 1', 'The same with mate. Queen and bishop aim at h7, and knight f6 holds it.', 'Cùng cách đó để chiếu hết. Hậu và Tượng nhắm h7, còn Mã f6 đang giữ.'],
      ['Bxf6', 'gxf6', 'Remove the guard first.', 'Loại quân gác trước.', 'Now only the king watches h7.', 'Giờ chỉ còn Vua canh h7.'],
      ['Qxh7#', '', 'Take.', 'Ăn.', 'Mate, with bishop c2 behind the queen.', 'Chiếu hết, có Tượng c2 đỡ sau lưng Hậu.'],
    ],
    takeaway: ['Do not ask only “what can I take?” but “what protects it?”', 'Đừng chỉ hỏi “ăn được gì?”, hãy hỏi “ai đang giữ nó?”'],
  },
  clearance: {
    fen: '5rk1/5pp1/6P1/8/8/8/K4PP1/1Q5R w - - 0 1',
    spot: ['You see the winning move, but your own piece stands in its way.', 'Bạn thấy nước thắng, nhưng quân của chính mình chắn đường.'],
    mistake: ['Moving the blocker away slowly. Clear the line with check, so that Black has no time.', 'Rút quân chắn một cách từ tốn. Hãy dọn đường kèm chiếu để Đen không có thời gian.'],
    rows: [
      ['Rh8+', 'Kxh8', 'You want your queen on the h-file, but the rook is in front. Send it off with check.', 'Bạn muốn Hậu vào cột h, nhưng Xe đứng ngay đó. Cho nó đi kèm nước chiếu.', 'The h-file is clear and the king is on it.', 'Cột h đã trống, và Vua đứng ngay trên cột.'],
      ['Qh1+', 'Kg8', 'The queen comes to the free square.', 'Hậu vào ô vừa trống.', 'Pawn g6 guards h7 for you.', 'Tốt g6 giữ sẵn ô h7 cho bạn.'],
      ['Qh7#', '', 'Mate.', 'Chiếu hết.', 'A whole rook was a fair price for one free file.', 'Một Xe là cái giá hợp lý cho một cột trống.'],
    ],
    takeaway: ['If your own piece is in the way, look for its loudest exit: a check or a capture.', 'Nếu quân mình chắn đường, hãy tìm lối ra ồn ào nhất cho nó: chiếu hoặc ăn quân.'],
  },
};

const cache = new Map<TacticId, GuidedLesson>();

export function tacticGuide(id: TacticId): GuidedLesson {
  const hit = cache.get(id);
  if (hit) return hit;
  const lesson = buildGuide(TACTIC_GUIDES[id].fen, TACTIC_GUIDES[id]);
  cache.set(id, lesson);
  return lesson;
}
