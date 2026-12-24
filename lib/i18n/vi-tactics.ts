/**
 * Vietnamese translations for Middlegame Tactics and UI controls.
 */
export const viTactics: Record<string, string> = {
  // UI & Metadata
  '{done} of {total} completed': 'Xong {done}/{total} chủ đề',
  'Topic {n} of {total}': 'Chủ đề {n}/{total}',
  'Middlegame Tactics': 'Chiến thuật trung cuộc',
  'Practice all 18 chess tactical motifs from Lichess Practice: pins, skewers, forks, zugzwang, Greek gift, interference, and more.':
    'Luyện tập trọn bộ 18 đòn chiến thuật trung cuộc kinh điển từ Lichess Practice: đòn giằng, đòn xiên, bắt đôi, chiếu kép, Zugzwang, Greek Gift và nhiều hơn nữa.',
  'Master the 18 essential tactical motifs with interactive lessons and infinite themed drills.':
    'Làm chủ 18 đòn chiến thuật thiết yếu với bài học tương tác và kho bài tập vô hạn theo từng chủ đề.',
  '{done} / {total} exercises': '{done} / {total} bài',
  'Try a different move, use a hint, or reveal the solution.':
    'Hãy thử nước đi khác, dùng gợi ý hoặc xem lời giải.',
  'Keep going!': 'Tiếp tục nào!',
  'Nice move! Opponent replies — find the continuation.':
    'Nước đi hay! Đối thủ vừa đáp trả — hãy tìm nước kế tiếp.',
  'All tactics': 'Tất cả chủ đề',
  'Exercise {n} of {total}': 'Bài {n} / {total}',
  'Reset progress': 'Đặt lại tiến độ',
  'Play the winning move on the board.': 'Hãy đi nước thắng thế trên bàn cờ.',
  'Completed all 5 exercises in this topic!': 'Bạn đã hoàn thành cả 5 bài tập của chủ đề này!',
  'Show solution': 'Xem lời giải',
  'Next exercise': 'Bài tiếp theo',
  'Next topic': 'Chủ đề tiếp theo',

  // Sections
  'Fundamental tactics': 'Chiến thuật cơ bản',
  'Eight core tactical patterns every player relies on in the middlegame.':
    'Tám đòn chiến thuật cốt lõi mà mọi kỳ thủ đều cần nắm vững trong trung cuộc.',
  'Advanced tactics': 'Chiến thuật nâng cao',
  'Ten sharper combinations to spot hidden sacrifices and tactical themes.':
    'Mười đòn phối hợp sắc bén giúp bạn phát hiện các nước thí quân và ý tưởng ẩn sâu.',

  // 1. The Pin
  'Pin it to win it': 'Ghim chặt để chiến thắng',
  'A pin restricts an enemy piece from moving because doing so would expose a more valuable piece—or the king—behind it.':
    'Đòn giằng khiến quân đối phương không thể (hoặc không dám) rời vị trí vì sẽ làm lộ Vua hoặc quân giá trị hơn đứng phía sau.',

  // 2. The Skewer
  'Yum - skewers!': 'Xiên gọn quân phía sau!',
  'A skewer attacks a high-value piece (or the king) along a line so that when it steps aside, a valuable target behind it falls.':
    'Đòn xiên tấn công quân giá trị cao (hoặc Vua) trên một tuyến khiến nó buộc phải tránh đi, làm lộ mục tiêu quý giá phía sau.',

  // 3. The Fork
  'Use the fork, Luke': 'Một nước đánh hai mục tiêu',
  'A fork uses a single piece to attack two or more enemy targets at once so the opponent cannot save everything.':
    'Đòn bắt đôi dùng một quân tấn công đồng thời hai hoặc nhiều mục tiêu của đối phương khiến họ không thể cứu hết.',

  // 4. Discovered Attacks
  'Including discovered checks': 'Bao gồm cả chiếu mở',
  'Moving a piece out of the way uncovers an attack from a slider hiding behind it—turning a two-piece team into an unblockable threat.':
    'Di chuyển một quân ra khỏi tuyến tấn công để mở đường cho quân tầm xa phía sau — tạo thành đe dọa kép cực kỳ nguy hiểm.',

  // 5. Double Check
  'A very powerful tactic': 'Đòn chiến thuật cực mạnh',
  'When two pieces check the king simultaneously, neither capturing nor blocking can answer both checks—the king is forced to move.':
    'Khi hai quân cùng lúc chiếu Vua, đối phương không thể ăn quân hay che chắn cùng lúc cả hai mũi chiếu — Vua bắt buộc phải chạy.',

  // 6. Overloaded Pieces
  'They have too much work': 'Gánh vác quá nhiều nhiệm vụ',
  'An overloaded defender has two vital duties at once; attacking or taking one leaves the other fatally exposed.':
    'Một quân phòng thủ bị quá tải phải giữ hai nhiệm vụ sống còn cùng lúc; đánh vào một bên sẽ khiến bên kia sụp đổ.',

  // 7. Zwischenzug
  'In-between moves': 'Nước trung gian bất ngờ',
  'Before making an expected recapture, insert a stronger forcing move—such as a check or mate threat—that wins material.':
    'Trước khi đi nước ăn lại theo quán tính, hãy chêm vào một nước cưỡng bức mạnh hơn — như chiếu Vua hoặc dọa hết — để đoạt lợi thế.',

  // 8. X-Ray
  'Attacking through an enemy piece': 'Tấn công xuyên qua quân đối phương',
  'A long-range piece can attack or defend a critical square right through an opposing piece standing in between.':
    'Quân tầm xa có thể tấn công hoặc bảo vệ một ô trọng yếu xuyên qua cả quân đối phương đang chắn ở giữa.',

  // 9. Zugzwang
  'Being forced to move': 'Bắt buộc phải đi và tự thua',
  'In Zugzwang, every legal move damages the opponent’s position—if they could simply pass their turn, they would survive, yet they must move.':
    'Trong thế Zugzwang, mọi nước đi hợp lệ đều làm thế cờ của đối phương sụp đổ — giá như được bỏ lượt thì họ đã hòa, nhưng luật buộc phải đi.',

  // 10. Interference
  'Interpose a piece to great effect': 'Chêm quân cắt đứt tuyến phòng thủ',
  'Interference jams a piece onto the intersection of two enemy defensive lines, severing communication between defenders.':
    'Đòn cản phá chêm một quân ngay vào giao điểm của hai tuyến phòng thủ đối phương, khiến hai quân giữ không thể phối hợp được nữa.',

  // 11. Greek Gift
  'Study the greek gift sacrifice': 'Nghiên cứu nước thí Tượng h7 kinh điển',
  'The Greek Gift sacrifices a bishop on h7 (or h2 for Black) with check against a castled king, followed by Ng5+ and Qh5 to launch a decisive mating attack.':
    'Greek Gift là đòn thí Tượng vào ô h7 (hoặc h2 với Đen) kèm chiếu vào Vua đã nhập thành, rồi kéo Ng5+ và Qh5 mở cuộc tấn công chiếu hết.',

  // 12. Deflection
  'Distracting a defender': 'Kéo quân phòng thủ rời vị trí',
  'Deflection forces an opponent’s key defender away from its duty by attacking or sacrificing on a square it is forced to answer.':
    'Đòn đánh lạc hướng ép quân phòng thủ chủ chốt của đối phương phải rời bỏ nhiệm vụ bằng cách tấn công hoặc thí quân ở ô nó buộc phải phản ứng.',

  // 13. Attraction
  'Lure a piece to a bad square': 'Dụ quân địch bước vào ô xấu',
  'Attraction uses a sacrifice to pull an enemy piece (often the king or queen) onto an exposed square where a fork, skewer, or mate awaits.':
    'Đòn thu hút dùng nước thí quân để dụ Vua hoặc Hậu đối phương bước lên một ô bất lợi, nơi đòn bắt đôi, đòn xiên hoặc chiếu hết đã giăng sẵn.',

  // 14. Under promotion
  'Promote - but not to a queen!': 'Phong cấp — nhưng không phải Hậu!',
  'Sometimes promoting to a knight, rook, or bishop is the only winning move—either delivering an immediate knight fork/check or avoiding stalemate.':
    'Đôi khi phong thành Mã, Xe hoặc Tượng mới là nước thắng duy nhất — hoặc để chiếu/bắt đôi ngay bằng Mã, hoặc để tránh hòa Pat.',

  // 15. Desperado
  'A piece is lost, but it can still help': 'Quân sắp mất nhưng vẫn kịp cống hiến',
  'When a piece is doomed to fall anyway, a desperado sells its life for the highest possible price before disappearing.':
    'Khi một quân đã chắc chắn bị bắt, nước cảm tử sẽ bán mạng nó với cái giá cao nhất trước khi rời bàn cờ.',

  // 16. Counter Check
  'Respond to a check with a check': 'Đáp trả nước chiếu bằng một nước chiếu khác',
  'Instead of passively retreating when your king is checked, block or step out in a way that puts the enemy king in check—flipping the initiative.':
    'Thay vì thụ động chạy Vua khi bị chiếu, hãy che chắn hoặc bước Vua sao cho phản chiếu lại Vua đối phương — lật ngược thế chủ động ngay lập tức.',

  // 17. Undermining
  'Remove the defending piece': 'Triệt tiêu quân đang làm chỗ dựa',
  'Undermining directly captures the defender holding a critical piece or square together, causing the remaining defenses to collapse.':
    'Phá quân bảo vệ ăn thẳng quân đang giữ một mắt xích trọng yếu, khiến toàn bộ hệ thống phòng thủ còn lại sụp đổ.',

  // 18. Clearance
  'Get out of the way!': 'Nhường chỗ cho đòn quyết định!',
  'Clearance moves or sacrifices one of your own pieces off a crucial square, rank, file, or diagonal so another piece can step in decisively.':
    'Đòn giải phóng đưa (hoặc thí) một quân của chính bạn rời khỏi ô, cột, hàng hoặc đường chéo trọng yếu để quân mạnh hơn tiến vào tung đòn kết liễu.',
};
