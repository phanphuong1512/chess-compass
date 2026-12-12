/**
 * Vietnamese translations for Middlegame Tactics (18 motifs × 5 exercises) and UI controls.
 */
export const viTactics: Record<string, string> = {
  // UI & Metadata
  Topics: 'Chủ đề',
  'Exercises solved': 'Bài đã giải',
  Completed: 'Hoàn thành',
  '{done} of {total} completed': 'Xong {done}/{total} chủ đề',
  'Topic {n} of {total}': 'Chủ đề {n}/{total}',
  '{done} / {total} exercises': '{done}/{total} bài tập',
  'Middlegame Tactics': 'Chiến thuật trung cuộc',
  'Practice all 18 chess tactical motifs from Lichess Practice: pins, skewers, forks, zugzwang, Greek gift, interference, and more.':
    'Luyện tập trọn bộ 18 đòn chiến thuật trung cuộc kinh điển từ Lichess Practice: đòn giằng, đòn xiên, bắt đôi, chiếu kép, Zugzwang, Greek Gift và nhiều hơn nữa.',
  'Master the 18 essential tactical motifs with interactive lessons and infinite themed drills.':
    'Làm chủ 18 đòn chiến thuật thiết yếu với bài học tương tác và kho bài tập vô hạn theo từng chủ đề.',
  '{done} / {total} completed': 'Hoàn thành {done} / {total}',
  '{done} / {total} exercises': '{done} / {total} bài',
  'Try a different move, use a hint, or reveal the solution.':
    'Hãy thử nước đi khác, dùng gợi ý hoặc xem lời giải.',
  'Keep going!': 'Tiếp tục nào!',
  'Nice move! Opponent replies — find the continuation.':
    'Nước đi hay! Đối thủ vừa đáp trả — hãy tìm nước kế tiếp.',
  'All tactics': 'Tất cả chủ đề',
  'Guided lessons': 'Bài học hướng dẫn',
  'Infinite drills': 'Luyện tập vô hạn',
  Concept: 'Khái niệm',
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
  'The Pin': 'Đòn giằng (Pin)',
  'Pin it to win it': 'Ghim chặt để chiến thắng',
  'A pin restricts an enemy piece from moving because doing so would expose a more valuable piece—or the king—behind it.':
    'Đòn giằng khiến quân đối phương không thể (hoặc không dám) rời vị trí vì sẽ làm lộ Vua hoặc quân giá trị hơn đứng phía sau.',
  'Pinning the queen to the king': 'Ghim Hậu vào Vua',
  'Pin Black’s queen directly to the king along a protected diagonal.':
    'Ghim thẳng Hậu Đen vào Vua trên đường chéo có quân bảo vệ.',
  'Ba4 creates an absolute pin on the a4–e8 diagonal. Since Nc3 defends a4, Qxa4 drops the queen for a bishop and knight.':
    'Ba4 tạo đòn giằng tuyệt đối trên đường chéo a4–e8. Vì Nc3 bảo vệ a4 nên Qxa4 sẽ mất Hậu đổi lấy Tượng và Mã.',
  'Piling up on a pinned knight': 'Tấn công dồn vào Mã đang bị giằng',
  'Black’s knight on c6 is pinned to the king. Attack it with a pawn.':
    'Mã Đen ở c6 đang bị ghim vào Vua. Hãy dùng Tốt tấn công tiếp vào nó.',
  'A pinned piece cannot move away. Pushing d4–d5 attacks the immobilized knight and wins it cleanly.':
    'Quân bị giằng tuyệt đối không thể chạy. Đẩy d4–d5 tấn công trực tiếp con Mã bất động và bắt gọn.',
  'Pinning the rook to the king': 'Ghim Xe vào Vua',
  'Slide your bishop onto a guarded square to pin the rook.':
    'Đưa Tượng lên ô có quân bảo vệ để ghim Xe vào Vua.',
  'Bc4 pins the f7-rook to the g8-king while remaining protected by the b3-pawn, winning the exchange.':
    'Bc4 ghim Xe f7 vào Vua g8 trong khi vẫn được Tốt b3 bảo vệ, giúp Trắng thắng chất.',
  'Pinning a rook to the queen': 'Ghim Xe vào Hậu',
  'Even without the king behind it, a rook can be pinned to a queen.':
    'Ngay cả khi không có Vua phía sau, Xe vẫn có thể bị ghim vào Hậu.',
  'Bf3 pins the d5-rook to the c6-queen while piling up a second attacker on d5.':
    'Bf3 ghim Xe d5 vào Hậu c6 đồng thời tạo thêm mũi tấn công thứ hai vào ô d5.',
  'Pinning a knight to the king': 'Ghim Mã vào Vua',
  'Pin the d7-knight to Black’s king along the a4–e8 diagonal.':
    'Ghim Mã d7 vào Vua Đen trên đường chéo a4–e8.',
  'Ba4 creates an absolute pin against Kd8. Because Rd1 already attacks d7, the immobilized knight falls cleanly.':
    'Ba4 tạo đòn giằng tuyệt đối vào Vua d8. Vì Rd1 đang công kích sẵn d7, con Mã bị ghim sẽ mất trắng.',

  // 2. The Skewer
  'The Skewer': 'Đòn xiên (Skewer)',
  'Yum - skewers!': 'Xiên gọn quân phía sau!',
  'A skewer attacks a high-value piece (or the king) along a line so that when it steps aside, a valuable target behind it falls.':
    'Đòn xiên tấn công quân giá trị cao (hoặc Vua) trên một tuyến khiến nó buộc phải tránh đi, làm lộ mục tiêu quý giá phía sau.',
  'Back-rank rook skewer': 'Đòn xiên Xe ở hàng ngang cuối',
  'Check the king on the eighth rank so the queen behind it cannot escape.':
    'Chiếu Vua ở hàng ngang 8 để bắt Hậu đứng phía sau.',
  'Ra8+ skewers Black’s king and queen along the back rank. Once Ke7 gets out of check, Rxh8 wins the queen.':
    'Ra8+ xiên Vua và Hậu Đen dọc hàng ngang cuối. Khi Vua e7 tránh chiếu, Rxh8 ăn gọn Hậu.',
  'Long-diagonal bishop skewer': 'Đòn xiên Tượng trên đường chéo lớn',
  'Attack the king along the h8-diagonal to pick off the rook in the corner.':
    'Chiếu Vua dọc đường chéo h8 để bắt Xe nằm trong góc.',
  'Bd4+ skewers the king and the h8-rook. Because Rf1 and g5 cut off all other squares, Kg8 is forced and Bxh8 wins the rook.':
    'Bd4+ xiên Vua và Xe h8. Vì Rf1 và g5 khóa hết các ô khác, Kg8 là bắt buộc và Bxh8 ăn Xe.',
  'Central file queen skewer': 'Đòn xiên Hậu trên cột d trung tâm',
  'Align your queen behind Black’s exposed king on the d-file.':
    'Đặt Hậu thẳng hàng sau lưng Vua Đen lộ thiên trên cột d.',
  'Qd1+ attacks the king and skewers the queen on d8 along the open d-file.':
    'Qd1+ chiếu Vua và xiên thẳng Hậu ở d8 dọc cột d mở.',
  'Sixth-rank rook skewer': 'Đòn xiên Xe trên hàng ngang 6',
  'Use the rook to skewer the king and queen along the sixth rank.':
    'Dùng Xe xiên Vua và Hậu dọc hàng ngang thứ 6.',
  'Rh6+ forces Black’s king out of check, leaving the a6-queen undefended behind it.':
    'Rh6+ buộc Vua Đen né chiếu, bỏ lại Hậu a6 không người bảo vệ phía sau.',
  'Diagonal bishop-rook skewer': 'Đòn xiên Tượng bắt Xe theo đường chéo',
  'Check the king along the a3–f8 diagonal to win the rook behind it.':
    'Chiếu Vua trên đường chéo a3–f8 để bắt Xe phía sau.',
  'Ba3+ attacks the king on d6 and skewers the f8-rook directly behind it.':
    'Ba3+ chiếu Vua ở d6 và xiên thẳng Xe f8 nằm ngay phía sau.',

  // 3. The Fork
  'The Fork': 'Đòn bắt đôi (Fork)',
  'Use the fork, Luke': 'Một nước đánh hai mục tiêu',
  'A fork uses a single piece to attack two or more enemy targets at once so the opponent cannot save everything.':
    'Đòn bắt đôi dùng một quân tấn công đồng thời hai hoặc nhiều mục tiêu của đối phương khiến họ không thể cứu hết.',
  'The classic knight fork': 'Đòn Mã bắt đôi kinh điển',
  'Jump the knight to c7 to attack king and rook simultaneously.':
    'Nhảy Mã vào c7 để chiếu Vua đồng thời uy hiếp Xe.',
  'Nc7+ forks the e8-king and the a8-rook; once the king steps out of check, Nxa8 wins the rook.':
    'Nc7+ bắt đôi Vua e8 và Xe a8; khi Vua chạy chiếu, Nxa8 ăn Xe.',
  'Knight family fork on king and queen': 'Mã bắt đôi Vua và Hậu',
  'Find the checking square that also attacks Black’s queen.':
    'Tìm ô chiếu Vua mà đồng thời tấn công luôn Hậu Đen.',
  'Nf7+ forks the h8-king and d6-queen. After Kg8, Nxd6 captures the queen cleanly.':
    'Nf7+ bắt đôi Vua h8 và Hậu d6. Sau Kg8, Nxd6 bắt gọn Hậu.',
  'The humble pawn fork': 'Đòn Tốt bắt đôi giản dị',
  'Push a pawn to attack two Black pieces at the same time.':
    'Đẩy Tốt tấn công đồng thời hai quân Đen cùng lúc.',
  'Playing c5 forks the b6-rook and d6-knight. Neither can save both, so White wins material.':
    'Đẩy c5 bắt đôi Xe b6 và Mã d6. Đen không thể cứu cả hai nên Trắng lời quân.',
  'Queen fork from the back rank': 'Hậu bắt đôi từ hàng ngang cuối',
  'Check the king and attack the loose rook on h4 in one move.':
    'Chiếu Vua đồng thời đánh vào Xe h4 không được bảo vệ chỉ bằng một nước.',
  'Qe1+ forks the king on the open e-file and the undefended rook on h4 along the e1–h4 diagonal.':
    'Qe1+ bắt đôi Vua trên cột e mở và Xe h4 đứng trơ trọi trên đường chéo e1–h4.',
  'Bishop fork on king and rook': 'Tượng bắt đôi Vua và Xe',
  'Swing your bishop onto the center to check the king and attack the b2-rook.':
    'Đưa Tượng vào trung tâm để chiếu Vua đồng thời tấn công Xe b2.',
  'Bd4+ forks the g7-king and the undefended rook on b2 along opposite diagonals.':
    'Bd4+ bắt đôi Vua g7 và Xe b2 không người bảo vệ theo hai đường chéo ngược chiều.',

  // 4. Discovered Attacks
  'Discovered Attacks': 'Đòn tấn công mở',
  'Including discovered checks': 'Bao gồm cả chiếu mở',
  'Moving a piece out of the way uncovers an attack from a slider hiding behind it—turning a two-piece team into an unblockable threat.':
    'Di chuyển một quân ra khỏi tuyến tấn công để mở đường cho quân tầm xa phía sau — tạo thành đe dọa kép cực kỳ nguy hiểm.',
  'Discovered check wins the queen': 'Chiếu mở bắt gọn Hậu',
  'Move the knight to attack the b8-queen while unleashing a rook check.':
    'Chạy Mã tấn công Hậu b8 đồng thời mở đường cho Xe chiếu Vua.',
  'Nc6+ discovers check from the e1-rook and attacks the b8-queen. Forced to move the king, Black loses the queen.':
    'Nc6+ mở đường chiếu từ Xe e1 đồng thời đe dọa Hậu b8. Buộc phải chạy Vua, Đen mất Hậu.',
  'Bishop clears the d-file': 'Tượng dạt ra mở cột d chiếu',
  'Move your bishop to attack Black’s queen while uncovering check from d1.':
    'Di chuyển Tượng để tấn công Hậu Đen đồng thời mở chiếu từ d1.',
  'Bc6+ discovers check from Rd1 onto the d8-king and simultaneously hits the b5-queen, which cannot capture or flee.':
    'Bc6+ mở chiếu từ Rd1 vào Vua d8 đồng thời đánh vào Hậu b5 khiến Đen không thể ăn lại hay chạy.',
  'Grabbing a pawn with discovered check': 'Ăn Tốt kèm chiếu mở',
  'Your bishop blocks the b1-rook. Move it with check to win the b8-rook.':
    'Tượng đang chắn đường Xe b1. Hãy chạy Tượng kèm chiếu để ăn Xe b8.',
  'Bxf7+ forces the king to deal with the check while Rb1 captures the undefended rook on b8.':
    'Bxf7+ buộc Vua Đen phải xử lý nước chiếu trong lúc Rb1 ăn gọn Xe b8.',
  'Queen and knight discovered check': 'Hậu và Mã phối hợp chiếu mở',
  'Hop the knight out of the e-file to check the king and attack Black’s queen.':
    'Nhảy Mã khỏi cột e để mở chiếu Vua và đánh vào Hậu Đen.',
  'Nc5+ uncovers a check from Re1 onto the e7-king while hitting the queen on a4.':
    'Nc5+ mở chiếu từ Re1 lên Vua e7 đồng thời tấn công Hậu ở a4.',
  'Discovered check against the rook': 'Chiếu mở tấn công Xe góc bàn cờ',
  'Capture on g7 with discovered check while hitting the corner rook.':
    'Ăn Tốt g7 kèm chiếu mở và uy hiếp Xe góc h8.',
  'Bxg7+ discovers check from the d1-rook onto d8 and simultaneously attacks the rook on h8.':
    'Bxg7+ mở chiếu từ Xe d1 lên d8 và đồng thời tấn công Xe ở h8.',

  // 5. Double Check
  'Double Check': 'Đòn chiếu kép',
  'A very powerful tactic': 'Đòn chiến thuật cực mạnh',
  'When two pieces check the king simultaneously, neither capturing nor blocking can answer both checks—the king is forced to move.':
    'Khi hai quân cùng lúc chiếu Vua, đối phương không thể ăn quân hay che chắn cùng lúc cả hai mũi chiếu — Vua bắt buộc phải chạy.',
  'Instant double-check mate': 'Chiếu kép hết cờ ngay lập tức',
  'Jump the knight so both the knight and the e1-rook deliver checkmate.':
    'Nhảy Mã sao cho cả Mã lẫn Xe e1 cùng tung đòn chiếu hết.',
  'Nf6# is a double checkmate: neither d7 nor Bf8 can capture on f6 because the e1-rook also checks the king.':
    'Nf6# là đòn chiếu kép hết cờ: cả Tốt d7 lẫn Tượng f8 đều không thể ăn lên f6 vì Xe e1 cũng đang chiếu Vua.',
  'Double check into smothered mate': 'Chiếu kép mở màn chiếu bí ngạt (Smothered mate)',
  'Black threatens Qc1+! Launch a double check that forces the king into the corner.':
    'Đen đang dọa Qc1+! Hãy tung đòn chiếu kép ép Vua chui vào góc.',
  'Nh6+ unleashes a double check with Qa2. After Kh8, Qg8+ Rxg8 forces the classic Nf7# smothered mate!':
    'Nh6+ tung đòn chiếu kép cùng Qa2. Sau Kh8, Qg8+ Rxg8 dẫn tới đòn chiếu bí ngạt Nf7# kinh điển!',
  'Double check wins the queen': 'Chiếu kép bắt Hậu',
  'Deliver a double check that also hits Black’s queen on b5.':
    'Tung đòn chiếu kép đồng thời nhắm vào Hậu Đen ở b5.',
  'Nc7+ gives double check from the knight and Re1—neither capture nor block is legal, and Kd7 drops Qxb5.':
    'Nc7+ chiếu kép từ Mã và Re1 — mọi nước ăn hay che đều bất hợp lệ, và Kd7 mất Hậu b5.',
  'Bishop and rook double check': 'Tượng và Xe phối hợp chiếu kép',
  'Move the bishop onto a checking square while uncovering the e1-rook.':
    'Đưa Tượng vào ô chiếu đồng thời mở đường chiếu cho Xe e1.',
  'Bc6+ is a double check—b7xc6 is illegal because Re1 also checks e8. After Kf8, Bxb5 wins the rook.':
    'Bc6+ là chiếu kép — b7xc6 phạm luật vì Xe e1 cũng chiếu e8. Sau Kf8, Bxb5 ăn Xe.',
  'Bishop and rook double-check mate': 'Chiếu kép hết cờ bằng Tượng và Xe',
  'Deliver a double check with bishop and rook that leaves Black no escape.':
    'Tung đòn chiếu kép bằng Tượng và Xe khiến Đen không còn đường thoát.',
  'Bg6# is a double checkmate: neither Be7 nor Ne5 can interpose because two pieces check the king at once.':
    'Bg6# là đòn chiếu kép hết cờ: cả Be7 lẫn Ne5 đều không thể cản vì hai quân cùng lúc chiếu Vua.',

  // 6. Overloaded Pieces
  'Overloaded Pieces': 'Quân quá tải',
  'They have too much work': 'Gánh vác quá nhiều nhiệm vụ',
  'An overloaded defender has two vital duties at once; attacking or taking one leaves the other fatally exposed.':
    'Một quân phòng thủ bị quá tải phải giữ hai nhiệm vụ sống còn cùng lúc; đánh vào một bên sẽ khiến bên kia sụp đổ.',
  'Overloaded queen on the back rank': 'Hậu quá tải ở hàng ngang cuối',
  'Black’s queen guards both d4 and the e8 back rank. Exploit it.':
    'Hậu Đen vừa phải giữ d4 vừa canh hàng ngang e8. Hãy khai thác điều đó.',
  'Rxd4 wins the rook outright—if Black recaptures with Qxd4, Re8# is checkmate.':
    'Rxd4 ăn luôn Xe — nếu Đen ăn lại Qxd4 thì Re8# chiếu hết.',
  'Rook overloaded on the d-file': 'Xe quá tải trên cột d',
  'Take the d4-bishop—only Black’s d8-rook can recapture.':
    'Ăn Tượng d4 — chỉ có Xe d8 của Đen mới ăn lại được.',
  'Rxd4 wins the bishop because Rxd4 abandons the eighth rank and walks straight into Re8#.':
    'Rxd4 ăn gọn Tượng vì nếu Rxd4 ăn lại sẽ bỏ trống hàng ngang 8 và dính ngay Re8#.',
  'An overloaded pawn': 'Tốt quá tải',
  'The f7-pawn is guarding both g6 and e6. Force it to abandon one.':
    'Tốt f7 đang phải giữ cả g6 lẫn e6. Hãy ép nó rời bỏ một ô.',
  'Qxg6 forces fxg6, removing the pawn’s protection of e6 so Rxe6 wins a free knight.':
    'Qxg6 buộc fxg6, làm mất chốt bảo vệ e6 để Rxe6 bắt không con Mã.',
  'Queen cannot defend knight and e8': 'Hậu không thể giữ cả Mã lẫn e8',
  'Capture the e4-knight while Black’s queen is tied down to defending e8.':
    'Ăn Mã e4 trong khi Hậu Đen bị trói chân phải giữ ô e8.',
  'Qxe4! If Black recaptures with Qxe4, Rxe4 leaves White ahead with Re8# back-rank pressure intact.':
    'Qxe4! Nếu Đen ăn lại Qxe4, Rxe4 giúp Trắng lời quân trong khi sức ép chiếu hết hàng ngang e8 vẫn còn nguyên.',
  'Queen guarding two pieces and mate': 'Hậu ôm đồm giữ hai quân và chống chiếu hết',
  'Black’s queen must protect d5, f6, and e8 all at once. Strike on d5.':
    'Hậu Đen vừa phải bảo vệ d5, f6 lại vừa canh e8 cùng lúc. Hãy đánh thẳng vào d5.',
  'Nxd5! Neither the f6-knight nor the d8-queen can hold d5 without dropping the e8 back rank to Re8#.':
    'Nxd5! Cả Mã f6 lẫn Hậu d8 đều không dám giữ d5 vì sẽ hở hàng ngang e8 dính ngay Re8#.',

  // 7. Zwischenzug
  Zwischenzug: 'Nước xen giữa (Zwischenzug)',
  'In-between moves': 'Nước trung gian bất ngờ',
  'Before making an expected recapture, insert a stronger forcing move—such as a check or mate threat—that wins material.':
    'Trước khi đi nước ăn lại theo quán tính, hãy chêm vào một nước cưỡng bức mạnh hơn — như chiếu Vua hoặc dọa hết — để đoạt lợi thế.',
  'In-between capture wins the back rank': 'Nước ăn xen giữa thắng hàng ngang cuối',
  'Black just took on c3 attacking your rook. Ignore c3 and find a sharper move.':
    'Đen vừa ăn lên c3 uy hiếp Xe của bạn. Hãy bỏ qua c3 để tìm nước sắc bén hơn.',
  'Instead of recapturing bxc3 (which loses to Qxd2), Rxd7 wins Black’s queen—since Rxd7 runs into Re8#.':
    'Thay vì ăn lại bxc3 (thua trước Qxd2), Rxd7 bắt gọn Hậu Đen — vì Rxd7 ăn lại sẽ dính Re8#.',
  'Intermediate queen trade wins a rook': 'Đổi Hậu xen giữa để lời một Xe',
  'Recapturing on c3 drops the rook. Insert a stronger capture on d8 first.':
    'Ăn lại c3 ngay sẽ mất Xe. Hãy chêm nước ăn trên d8 mạnh hơn trước.',
  'Qxd8! After Rxd8, Rxd8+ forces Qe8 3. Rxe8#, or Black loses a whole rook cleanly.':
    'Qxd8! Sau Rxd8, Rxd8+ ép Qe8 3. Rxe8#, nếu không Đen mất trắng một Xe.',
  'In-between rook check before recapturing': 'Chiếu Xe xen giữa trước khi ăn lại',
  'Recapturing on c3 leaves the game even. Slip in a forcing check on the e-file first.':
    'Ăn lại c3 chỉ đưa ván cờ về thế cân bằng. Hãy chen một nước chiếu cưỡng bức trên cột e trước.',
  'Re1+! Black cannot both save the king and protect the c5-queen/c3-bishop—Bxe1 drops the queen to Qxc5.':
    'Re1+! Đen không thể vừa cứu Vua vừa giữ Hậu c5 / Tượng c3 — Bxe1 sẽ mất Hậu vào tay Qxc5.',
  'In-between check saves the queen and wins material': 'Chiếu xen giữa cứu Hậu và lời quân',
  'Black just captured on c3 forking d1 and e2. Strike on d8 first.':
    'Đen vừa ăn lên c3 bắt đôi d1 và e2. Hãy đánh vào d8 trước đã.',
  'Rxd8+ forces Bf8, after which bxc3 wins material cleanly instead of losing the queen.':
    'Rxd8+ ép Bf8, sau đó bxc3 ăn gọn Mã thay vì mất Hậu.',
  'In-between queen check on f7': 'Hậu chiếu xen giữa trên f7',
  'Skip bxc3 (which hangs Qxc4) and insert a check on f7 first!':
    'Khoan ăn bxc3 (dễ hở Qxc4), hãy tung nước chiếu lên f7 trước!',
  'Qxf7+! After Kh8, bxc3 wins the knight cleanly while keeping White up a bishop and pawn.':
    'Qxf7+! Sau Kh8, bxc3 ăn gọn Mã mà vẫn giữ Trắng lời Tượng và Tốt.',

  // 8. X-Ray
  'X-Ray': 'Đòn tia X (X-Ray)',
  'Attacking through an enemy piece': 'Tấn công xuyên qua quân đối phương',
  'A long-range piece can attack or defend a critical square right through an opposing piece standing in between.':
    'Quân tầm xa có thể tấn công hoặc bảo vệ một ô trọng yếu xuyên qua cả quân đối phương đang chắn ở giữa.',
  'Rook X-ray through an enemy rook': 'Xe tia X xuyên qua Xe đối phương',
  'Your e1-rook looks blocked by Re6, yet it still backs up e8.':
    'Xe e1 trông như bị Re6 chặn đường, nhưng thực chất vẫn đang yểm trợ ô e8.',
  'Qxe8+ forces Rxe8, clearing the e-file so Re1 delivers Rxe8# right through where Black’s rook stood.':
    'Qxe8+ buộc Rxe8, mở thông cột e để Xe e1 lao lên Rxe8# chiếu hết xuyên qua vị trí Xe Đen vừa đứng.',
  'Back-rank X-ray along the eighth rank': 'Tia X dọc hàng ngang 8',
  'White’s a8-rook X-rays e8 through the c8-rook. Spring the mate.':
    'Xe a8 của Trắng đang chiếu tia X tới e8 xuyên qua Xe c8. Hãy tung đòn chiếu hết.',
  'Qxe8+ pulls Black’s rook away from c8 with Rxe8, allowing Rxe8#.':
    'Qxe8+ kéo Xe Đen rời khỏi c8 bằng Rxe8, mở đường cho Rxe8# chiếu hết.',
  'Bishop X-ray along the diagonal': 'Tượng tia X dọc đường chéo',
  'Capturing on c6 hangs your queen, but your bishop X-rays e8.':
    'Ăn thẳng c6 sẽ mất Hậu, nhưng Tượng của bạn đang yểm trợ tia X tới e8.',
  'Qxe8+ forces Bxe8, after which Bxe8 emerges a full bishop ahead because Ba4 defended e8 through Bc6.':
    'Qxe8+ buộc Bxe8, sau đó Bxe8 giúp Trắng lời nguyên một Tượng vì Ba4 đã bảo vệ e8 xuyên qua Bc6.',
  'Double X-ray clearance': 'Phối hợp tia X kép xuyên hậu',
  'Break through on c8 by trusting the X-ray support behind Black’s queen.':
    'Đột phá ngay vào c8 bằng cách tin vào lực lượng yểm trợ tia X sau lưng Hậu Đen.',
  'Qxc8! If Qxc8, Re8+ Qxe8 leads to Rxc8#, while declining drops the c8-rook.':
    'Qxc8! Nếu Qxc8, Re8+ Qxe8 dẫn tới Rxc8#, còn nếu từ chối thì Đen mất không Xe c8.',
  'X-ray defense on the d-file': 'Phòng ngự tia X trên cột d',
  'Trading on d6 gains nothing, but Rd1 supports d8 through Black’s queen.':
    'Đổi trên d6 chẳng được gì, nhưng Rd1 đang yểm trợ d8 xuyên qua Hậu Đen.',
  'Qxd8+ forces Qxd8 (for Rxd8#) or Qf8, winning at least a full rook.':
    'Qxd8+ buộc Qxd8 (dính Rxd8#) hoặc Qf8, giúp Trắng thắng ít nhất một Xe.',

  // 9. Zugzwang
  Zugzwang: 'Thế ép nước (Zugzwang)',
  'Being forced to move': 'Bắt buộc phải đi và tự thua',
  'In Zugzwang, every legal move damages the opponent’s position—if they could simply pass their turn, they would survive, yet they must move.':
    'Trong thế Zugzwang, mọi nước đi hợp lệ đều làm thế cờ của đối phương sụp đổ — giá như được bỏ lượt thì họ đã hòa, nhưng luật buộc phải đi.',
  'Rook tempo traps the edge king': 'Nước Xe bẫy Vua ngoài rìa bàn cờ',
  'Advance the rook to force Black’s king into a fatal Zugzwang.':
    'Tiến Xe ép Vua Đen rơi vào thế Zugzwang chí mạng.',
  'Rg4! Black is forced to step into Kh2 and Rxh4, walking into an unavoidable mating net.':
    'Rg4! Đen buộc phải đi Kh2 và chịu Rxh4, rơi vào lưới chiếu hết không thể tránh.',
  'Cornering the king with a waiting move': 'Dồn Vua vào góc bằng nước chờ',
  'Advance the king to put Black in Zugzwang.':
    'Tiến Vua lên để đẩy Đen vào thế Zugzwang.',
  'Kb6 takes away a7 and forces Kb8, after which Rc2 drives toward Rc8#.':
    'Kb6 khóa ô a7 và buộc Kb8, sau đó Rc2 mở đường tới Rc8#.',
  'Rook waiting move traps the edge king': 'Nước chờ Xe khóa Vua cạnh bàn cờ',
  'Put Black’s king in Zugzwang along the h-file so the h-pawn falls or mate follows.':
    'Đẩy Vua Đen vào Zugzwang trên cột h để ăn Tốt h hoặc chiếu hết.',
  'Rh2 forces Kg8 Rxh5 (or forces a mating net right in the corner).':
    'Rh2 buộc Kg8 Rxh5 hoặc tạo lưới chiếu hết ngay trong góc.',
  'Cornering the king with Kf7': 'Ép Vua trong góc bằng Kf7',
  'Step beside the pawn to put Black’s king in Zugzwang.':
    'Bước sang cạnh Tốt để đẩy Vua Đen vào thế Zugzwang.',
  'Kf7 forces Kh7, letting White drive g6+ and promote cleanly. Any other move only draws.':
    'Kf7 buộc Kh7, cho phép Trắng đẩy g6+ và phong cấp gọn gàng. Mọi nước khác chỉ hòa.',
  'Avoiding stalemate with a corner Zugzwang': 'Tránh hòa Pat bằng Zugzwang trong góc',
  'Kc2 would be stalemate! Find the king step that forces Black’s king onto a2.':
    'Kc2 sẽ bị hòa Pat! Hãy tìm bước Vua ép Vua Đen bước lên a2.',
  'Kc3! Black has no move except Ka2, allowing Kc2 and clean promotion of the b-pawn.':
    'Kc3! Đen không còn nước nào ngoài Ka2, nhường đường cho Kc2 và phong cấp Tốt b.',

  // 10. Interference
  Interference: 'Cắt đường liên lạc (Interference)',
  'Interpose a piece to great effect': 'Chêm quân cắt đứt tuyến phòng thủ',
  'Interference jams a piece onto the intersection of two enemy defensive lines, severing communication between defenders.':
    'Đòn cắt đường liên lạc chêm một quân ngay vào giao điểm của hai tuyến phòng thủ đối phương, khiến hai quân giữ không thể phối hợp được nữa.',
  'The Novotny knight on d7': 'Đòn Novotny nhảy Mã vào d7',
  'Ra7 defends g7 and Bf5 defends c8. Drop your knight onto their crossing square.':
    'Ra7 đang giữ g7 còn Bf5 giữ c8. Hãy đặt Mã ngay vào giao điểm của hai quân đó.',
  'Nd7!! cuts both lines at once: Bxd7 blocks the rook and allows Qxg7#, while Rxd7 blocks the bishop and allows Qc8+ Rd8 Qxd8#.':
    'Nd7!! cắt đồng thời cả hai tuyến: Bxd7 làm tắc Xe và dính Qxg7#, còn Rxd7 che Tượng và dính Qc8+ Rd8 Qxd8#.',
  'Novotny pawn push to d7': 'Đòn Novotny đẩy Tốt lên d7',
  'Push the d-pawn right onto the square where Black’s bishop and rook paths cross.':
    'Đẩy Tốt d tiến thẳng vào ô giao nhau giữa đường Tượng và đường Xe Đen.',
  'd7! Bxd7 blocks Ra7 so Qxg7# is mate, whereas Rxd7 blocks Bf5 and allows Rc8+ Rd8 Rxd8#.':
    'd7! Bxd7 làm vướng Ra7 để Qxg7# chiếu hết, còn Rxd7 chắn Bf5 khiến Đen thua trước Rc8+ Rd8 Rxd8#.',
  'Bishop Novotny on d7': 'Đòn Novotny đặt Tượng vào d7',
  'Place your bishop where Ra7’s rank and Bf5’s diagonal cross on d7.':
    'Đặt Tượng vào ô d7 nơi hàng ngang của Ra7 và đường chéo của Bf5 cắt nhau.',
  'Bd7!! Taking with the bishop blocks Ra7 and allows Qxg7#, while taking with the rook blocks Bf5 and leads to Rc8+ Rd8 Qg7#.':
    'Bd7!! Ăn bằng Tượng sẽ chắn đường Ra7 để Qxg7# hết cờ, còn ăn bằng Xe sẽ chắn đường Bf5 và thua Rc8+ Rd8 Qg7#.',
  'Black bishop interference on d2': 'Đen dùng Tượng cắt đường trên ô d2',
  'As Black, interpose your bishop on d2 to cut off both Ra2 and Bf4.':
    'Cầm Đen, hãy chêm Tượng vào ô d2 để cắt đứt đồng thời cả Ra2 và Bf4.',
  'Bd2!! Bxd2 blocks Ra2 so Qxg2# lands, while Rxd2 blocks Bf4 and allows Rc1+ and mate.':
    'Bd2!! Bxd2 làm tắc Ra2 giúp Qxg2# chiếu hết, còn Rxd2 che mất Bf4 để Rc1+ dứt điểm.',
  'Queenside bishop Novotny on e7': 'Đòn Novotny phía cánh Hậu trên e7',
  'Drop your bishop onto e7 to sever Rh7’s rank and Bc5’s diagonal at once.':
    'Đưa Tượng vào ô e7 để cắt đồng thời hàng ngang của Rh7 và đường chéo của Bc5.',
  'Be7!! Rxe7 blocks Bc5 and allows Rf8+ Re8 Qxb7#, while Bxe7 walks into Qxb7#.':
    'Be7!! Rxe7 chắn Bc5 dẫn tới Rf8+ Re8 Qxb7#, còn Bxe7 dính ngay Qxb7#.',

  // 11. Greek Gift
  'Greek Gift': 'Đòn hiến Tượng Greek Gift',
  'Study the greek gift sacrifice': 'Nghiên cứu nước thí Tượng h7 kinh điển',
  'The Greek Gift sacrifices a bishop on h7 (or h2 for Black) with check against a castled king, followed by Ng5+ and Qh5 to launch a decisive mating attack.':
    'Greek Gift là đòn thí Tượng vào ô h7 (hoặc h2 với Đen) kèm chiếu vào Vua đã nhập thành, rồi kéo Ng5+ và Qh5 mở cuộc tấn công chiếu hết.',
  'Classic French Greek Gift': 'Đòn Greek Gift kinh điển từ Phòng thủ Pháp',
  'Black lacks an f6-defender and e5 controls f6. Launch the Greek Gift sacrifice on h7!':
    'Đen thiếu Mã giữ ô f6 còn Tốt e5 lại khống chế f6. Hãy tung đòn thí Tượng vào h7!',
  'Bxh7+! Accepting Kxh7 runs into Ng5+ and Qh5, while declining with Kh8 leaves White a clean pawn up with a raging kingside attack.':
    'Bxh7+! Nếu Kxh7 nhận quân sẽ dính Ng5+ và Qh5, còn nếu lùi Kh8 thì Trắng lời Tốt cùng thế công áp đảo cánh Vua.',
  'Greek Gift with Ng5+ follow-up': 'Greek Gift kèm đòn tiếp nối Ng5+',
  'Black’s kingside has no f6-knight defending h7. Sacrifice the bishop and bring the knight!':
    'Cánh Vua Đen không có Mã f6 bảo vệ h7. Hãy thí Tượng và nhảy Mã lên!',
  'Bxh7+ Kxh7 Ng5+ strips open the kingside and prepares Qh5 for a decisive mating attack.':
    'Bxh7+ Kxh7 Ng5+ bóc toang hàng rào cánh Vua và chuẩn bị Qh5 dứt điểm.',
  'Queen enters the attack after Ng5+': 'Đưa Hậu tham chiến sau nước Ng5+',
  'Bring the queen to h5 to hammer h7 and f7!':
    'Kéo Hậu lên h5 để giáng đòn vào cả h7 lẫn f7!',
  'Qh5 threatens Qxf7+ and Qh7# decisively, forcing Black to give up material.':
    'Qh5 đe dọa trực tiếp Qxf7+ và Qh7#, buộc Đen phải thí quân để cứu vãn.',
  'Greek Gift after queenside development': 'Greek Gift khi đối phương dồn quân cánh Hậu',
  'Black’s pieces are clustered on the queenside—strike on h7 right away!':
    'Quân Đen đang dồn hết sang cánh Hậu — hãy đánh thẳng vào h7 ngay!',
  'Bxh7+! Whether Black plays Kxh7 (Ng5+) or retreats Kh8, White breaks open the kingside decisively.':
    'Bxh7+! Dù Đen chọn Kxh7 (gặp Ng5+) hay lùi Kh8, Trắng vẫn phá toang cánh Vua.',
  'Black executes the mirror Greek Gift on h2': 'Đen thực hiện Greek Gift đối xứng vào h2',
  'Mirror the Greek Gift as Black against White’s castled king.':
    'Áp dụng đòn Greek Gift từ phía Đen vào thành Vua của Trắng.',
  'Bxh2+ Kxh2 Ng4+ mirrors the classic sacrifice from Black’s side with Qh4 to follow.':
    'Bxh2+ Kxh2 Ng4+ tái hiện đòn thí kinh điển từ phía Đen với Qh4 sắp ập xuống.',

  // 12. Deflection
  Deflection: 'Đòn đánh lạc hướng (Deflection)',
  'Distracting a defender': 'Kéo quân phòng thủ rời vị trí',
  'Deflection forces an opponent’s key defender away from its duty by attacking or sacrificing on a square it is forced to answer.':
    'Đòn đánh lạc hướng ép quân phòng thủ chủ chốt của đối phương phải rời bỏ nhiệm vụ bằng cách tấn công hoặc thí quân ở ô nó buộc phải phản ứng.',
  'Deflecting the queen off the back rank': 'Đánh lạc hướng Hậu khỏi hàng ngang cuối',
  'Black’s queen guards d8. Pull it away from the back rank!':
    'Hậu Đen đang canh d8. Hãy kéo nó rời khỏi hàng ngang cuối!',
  'Qxc7! If Black recaptures with Qxc7, Rxd8# is checkmate; otherwise White wins the queen.':
    'Qxc7! Nếu Đen ăn lại Qxc7 thì Rxd8# chiếu hết; nếu không Trắng thắng Hậu.',
  'Queen check deflects the c6–c5 defense': 'Chiếu Hậu đánh lạc hướng tuyến c6–c5',
  'Either Qc6 or Rc5 must abandon c5 to answer a back-rank check!':
    'Hoặc Qc6 hoặc Rc5 phải rời bỏ ô c5 để đỡ nước chiếu hàng ngang cuối!',
  'Qb8+ forces Qc8 or Rc8, leading to Qxc8+ Rxc8 Rxc8# checkmate.':
    'Qb8+ buộc Qc8 hoặc Rc8, dẫn tới Qxc8+ Rxc8 Rxc8# chiếu hết.',
  'Queen sacrifice deflects the rook from e8': 'Thí Hậu kéo Xe rời khỏi e8',
  'Rb8 is the only defender of e8. Pull it off the b-file.':
    'Rb8 là quân duy nhất bảo vệ ô e8. Hãy lôi nó rời cột b.',
  'Qe8+ forces Rxe8, leaving Black’s rook unable to stop Rxe8#.':
    'Qe8+ buộc Rxe8, khiến Xe Đen bất lực trước đòn Rxe8#.',
  'Bishop deflection breaks e8': 'Tượng đánh lạc hướng phá vỡ ô e8',
  'Qd7 protects Re8. Deflect it or crack open f7 with check!':
    'Qd7 đang giữ Re8. Hãy đánh lạc hướng nó hoặc công phá f7 kèm chiếu!',
  'Bxf7+! If Black recaptures Qxf7, Qxf7+ Kxf7 Rxe8 wins a full rook.':
    'Bxf7+! Nếu Đen ăn lại Qxf7, thì Qxf7+ Kxf7 Rxe8 giúp Trắng thắng nguyên một Xe.',
  'Rook sacrifice deflects the back-rank guard': 'Thí Xe kéo quân giữ hàng ngang cuối',
  'Take on d7—if Rd8 recaptures, the back rank collapses!':
    'Ăn lên d7 — nếu Rd8 ăn lại, hàng ngang cuối sẽ sụp đổ!',
  'Rxd7! After Rxd7, Re8# is checkmate because Rd8 abandoned the back rank.':
    'Rxd7! Sau Rxd7, Re8# chiếu hết vì Rd8 đã rời khỏi hàng ngang cuối.',

  // 13. Attraction
  Attraction: 'Đòn thu hút quân (Attraction)',
  'Lure a piece to a bad square': 'Dụ quân địch bước vào ô xấu',
  'Attraction uses a sacrifice to pull an enemy piece (often the king or queen) onto an exposed square where a fork, skewer, or mate awaits.':
    'Đòn thu hút dùng nước thí quân để dụ Vua hoặc Hậu đối phương bước lên một ô bất lợi, nơi đòn bắt đôi, đòn xiên hoặc chiếu hết đã giăng sẵn.',
  'Lure the king to h8 for a knight fork': 'Dụ Vua lên h8 để dính đòn Mã bắt đôi',
  'Sacrifice the rook in the corner to drag Black’s king onto a forkable square.':
    'Thí Xe ở góc bàn cờ để lôi Vua Đen vào ô bị bắt đôi.',
  'Rh8+! Forced to play Kxh8, the king steps right into Nxf7+ forking Kh8 and Qd6.':
    'Rh8+! Buộc phải ăn Kxh8, Vua Đen bước thẳng vào Nxf7+ bắt đôi Vua h8 và Hậu d6.',
  'Rook sacrifice lures Kf8 into a knight fork': 'Thí Xe dụ Vua f8 vào thế Mã bắt đôi',
  'Sacrifice the rook on g8 to drag the king into a fork.':
    'Thí Xe vào g8 để lôi Vua Đen bước vào bẫy bắt đôi.',
  'Rg8+! Forced to take with Kxg8, Black’s king steps straight into Ne7+, forking king and c6-queen.':
    'Rg8+! Buộc phải ăn Kxg8, Vua Đen lao thẳng vào Ne7+ bắt đôi Vua và Hậu c6.',
  'Rook sacrifice lures the queen onto c8': 'Thí Xe dụ Hậu Đen lên c8',
  'Pull Black’s queen onto a square your knight can fork with the king.':
    'Kéo Hậu Đen vào ô mà Mã bạn có thể bắt đôi cùng với Vua.',
  'Rc8! Forced to capture Qxc8, Black’s queen falls immediately to Ne7+.':
    'Rc8! Buộc phải ăn Qxc8, Hậu Đen rơi ngay vào đòn Ne7+.',
  'Queen sacrifice attracts the king onto g8': 'Thí Hậu thu hút Vua vào g8',
  'Smash through g8 with the queen to lure Black’s king into a royal knight fork.':
    'Đập thẳng Hậu vào g8 để dụ Vua Đen dính đòn Mã bắt đôi.',
  'Qxg8+! Forced to capture Kxg8, Black immediately walks into Ne7+ forking Kg8 and Qc6.':
    'Qxg8+! Buộc phải ăn Kxg8, Đen dính ngay Ne7+ bắt đôi Vua g8 và Hậu c6.',
  'Attract the king onto g8 for a knight fork': 'Thu hút Vua vào g8 cho đòn bắt đôi',
  'Give up the rook on g8 to drag Kf8 into a knight fork.':
    'Thí Xe ở g8 để lôi Vua f8 vào tầm bắt đôi của Mã.',
  'Rg8+! Kxg8 is the only legal reply, walking directly into Ne7+ forking king and queen.':
    'Rg8+! Kxg8 là nước hợp lệ duy nhất, đẩy Vua Đen thẳng vào Ne7+ bắt đôi Vua và Hậu.',

  // 14. Under promotion
  'Under promotion': 'Phong quân nhẹ (Underpromotion)',
  'Promote - but not to a queen!': 'Phong cấp — nhưng không phải Hậu!',
  'Sometimes promoting to a knight, rook, or bishop is the only winning move—either delivering an immediate knight fork/check or avoiding stalemate.':
    'Đôi khi phong thành Mã, Xe hoặc Tượng mới là nước thắng duy nhất — hoặc để chiếu/bắt đôi ngay bằng Mã, hoặc để tránh hòa Pat.',
  'Knight promotion forks the queen': 'Phong Mã bắt đôi Hậu',
  'Queening gets captured on e8—promote to a piece that checks and forks!':
    'Phong Hậu sẽ bị ăn mất trên e8 — hãy phong quân biết chiếu và bắt đôi!',
  'e8=N+! Underpromoting to a knight gives check and forks the d6-queen, winning it on the next move.':
    'e8=N+! Phong thành Mã vừa chiếu Vua vừa bắt đôi Hậu d6, ăn gọn ở nước kế.',
  'The Saavedra rook underpromotion': 'Thế cờ Saavedra phong Xe kinh điển',
  'Promoting to a queen runs into Rc4+ Qxc4 stalemate! What should you promote to?':
    'Phong Hậu sẽ dính Rc4+ Qxc4 hòa Pat! Bạn nên phong quân gì?',
  'c8=R! Unlike a queen, a rook prevents Rc4+ Qxc4 from being stalemate (leaving a2 open), while threatening Ra8#.':
    'c8=R! Khác với Hậu, Xe tránh được bẫy hòa Pat Rc4+ Qxc4 (vì vẫn chừa ô a2 cho Vua Đen), đồng thời dọa Ra8#.',
  'Capture and promote to a knight—or get mated!': 'Ăn quân và phong Mã — nếu không sẽ bị chiếu hết!',
  'Promoting to a queen allows Qd1#! Find the checking underpromotion.':
    'Phong Hậu sẽ bị Qd1# chiếu hết ngay! Hãy tìm nước phong quân kèm chiếu.',
  'exf8=N+! The knight promotion checks on g6 and forks Black’s queen on d7.':
    'exf8=N+! Nước phong Mã vừa chiếu Vua g6 vừa bắt đôi Hậu d7.',
  'Avoid Qb1# by underpromoting on d8': 'Tránh Qb1# bằng nước phong Mã trên d8',
  'exd8=Q runs straight into Qb1+. Capture with a knight instead!':
    'exd8=Q sẽ dính ngay Qb1+. Hãy ăn lên bằng nước phong Mã!',
  'exd8=N+ checks the e6-king and forks the b7-queen cleanly.':
    'exd8=N+ chiếu Vua e6 và bắt đôi gọn Hậu b7.',
  'Knight promotion avoids Qe1# and forks': 'Phong Mã tránh Qe1# và bắt đôi Hậu',
  'c8=Q fails to Qe1#! Promote to a knight with check.':
    'c8=Q thua trước Qe1#! Hãy phong thành Mã kèm chiếu.',
  'c8=N+ checks Black’s king on b6 and captures the e7-queen next move.':
    'c8=N+ chiếu Vua b6 và ăn gọn Hậu e7 ở nước sau.',

  // 15. Desperado
  Desperado: 'Quân cảm tử (Desperado)',
  'A piece is lost, but it can still help': 'Quân sắp mất nhưng vẫn kịp cống hiến',
  'When a piece is doomed to fall anyway, a desperado sells its life for the highest possible price before disappearing.':
    'Khi một quân đã chắc chắn bị bắt, nước cảm tử sẽ bán mạng nó với cái giá cao nhất trước khi rời bàn cờ.',
  'Desperado knight grabs a bishop with check': 'Mã cảm tử ăn Tượng kèm chiếu',
  'Both knights are attacked. Use your doomed c6-knight to grab material with check first.':
    'Cả hai Mã đều đang bị uy hiếp. Hãy dùng Mã c6 sắp mất đi ăn quân kèm chiếu trước.',
  'Nxe7+! Instead of trading evenly with Rxc3, the desperado knight takes a bishop with check before White captures on c3.':
    'Nxe7+! Thay vì đổi ngang với Rxc3, Mã cảm tử ăn Tượng kèm chiếu trước khi Trắng thu hồi quân trên c3.',
  'Stalemate desperado saves a lost game': 'Xe cảm tử cầu hòa Pat cứu ván thua',
  'Down a queen with your king nearly boxed in, unleash the desperado rook!':
    'Kém cả Hậu trong lúc Vua gần như hết đường đi, hãy tung Xe cảm tử!',
  'Rxg7+ Kh8 Rg8+! Capturing on g8 leaves White’s king in stalemate—a classic desperado rescue.':
    'Rxg7+ Kh8 Rg8+! Nếu ăn vào g8, Vua Trắng rơi ngay vào thế Pat hòa — pha giải cứu kinh điển.',
  'Desperado rook grabs a bishop before trading knights': 'Xe cảm tử ăn Tượng trước khi đổi Mã',
  'Your e6-rook is attacked by f7 and Re8. Grab what you can before taking on c3!':
    'Xe e6 đang bị cả Tốt f7 lẫn Re8 đuổi. Hãy vơ tối đa chất trước khi ăn lại c3!',
  'Rxe7! Winning the e7-bishop first before recapturing on c3 puts White a full knight ahead.':
    'Rxe7! Ăn Tượng e7 trước rồi mới ăn lại trên c3 giúp Trắng lời nguyên một Mã.',
  'Rook desperado trades with check before capturing': 'Xe cảm tử đổi kèm chiếu trước khi bắt quân',
  'Check the e-file first so your rook cashes in before the c3-knight falls.':
    'Chiếu trên cột e trước để Xe kiếm lời trước khi Mã c3 bị bắt.',
  'Rxe8+ forces Bxe8, leaving c3 undefended for Rxc3.':
    'Rxe8+ buộc Bxe8, bỏ lại Mã c3 không người giữ để Rxc3.',
  'Desperado knight grabs the bishop before falling': 'Mã cảm tử ăn Tượng trước khi rơi',
  'Your c5-knight is under attack. Cash it in for the e6-bishop before Black reacts!':
    'Mã c5 đang bị tấn công. Hãy đổi nó lấy Tượng e6 trước khi Đen kịp phản ứng!',
  'Nxe6! Capturing on e6 wins material outright before Black can rescue the kingside.':
    'Nxe6! Ăn Tượng e6 mang lại lợi thế chất rõ rệt trước khi Đen kịp cứu cánh Vua.',

  // 16. Counter Check
  'Counter Check': 'Chiếu phản đòn (Counter Check)',
  'Respond to a check with a check': 'Đáp trả nước chiếu bằng một nước chiếu khác',
  'Instead of passively retreating when your king is checked, block or step out in a way that puts the enemy king in check—flipping the initiative.':
    'Thay vì thụ động chạy Vua khi bị chiếu, hãy che chắn hoặc bước Vua sao cho phản chiếu lại Vua đối phương — lật ngược thế chủ động ngay lập tức.',
  'Queen interposition with counter-check': 'Che Hậu kèm chiếu phản đòn',
  'Qb6+ checks your king. Block the diagonal with a counter-check!':
    'Qb6+ đang chiếu Vua bạn. Hãy che đường chéo đó bằng một nước chiếu ngược lại!',
  'Qd4+ stops the check and immediately checks h8 along the open long diagonal, guarded by c3.':
    'Qd4+ cản chiếu và lập tức chiếu ngược Vua h8 trên đường chéo lớn nhờ có Tốt c3 yểm trợ.',
  'Pawn fork counter-check': 'Đẩy Tốt che chiếu kèm phản chiếu bắt đôi',
  'Answer Qa5+ with a pawn push that checks and forks!':
    'Đáp trả Qa5+ bằng nước đẩy Tốt vừa chiếu lại vừa bắt đôi!',
  'b4+ blocks the check, counter-checks Black’s king on c5, and attacks the queen at the same time.':
    'b4+ cản đường chiếu, chiếu ngược Vua Đen ở c5 và tấn công luôn Hậu đối phương.',
  'Discovered counter-check with the king': 'Chạy Vua mở đường chiếu phản đòn',
  'Move your king out of Qh5+ so the rook checks e8 and the bishop hits h5!':
    'Bước Vua né Qh5+ sao cho Xe chiếu e8 còn Tượng bắt luôn Hậu h5!',
  'Kf1+! Stepping out of check uncovers a rook check from Re1 onto e8 AND reveals Bd1’s attack on Qh5.':
    'Kf1+! Vua né chiếu mở đường cho Xe e1 chiếu Vua e8 đồng thời lộ đòn Tượng d1 tấn công Qh5.',
  'Bishop block with counter-check': 'Che Tượng kèm chiếu phản đòn',
  'Qa6+ checks your cornered king. Interpose the bishop with a counter-check!':
    'Qa6+ đang chiếu Vua trong góc. Hãy đưa Tượng ra che kèm chiếu phản đòn!',
  'Ba2+ blocks Qa6+ and checks Kg8! Since Qf2 guards a2, Qxa2+ drops the queen with check.':
    'Ba2+ che Qa6+ và chiếu Vua g8! Vì Hậu f2 giữ a2 nên Qxa2+ sẽ mất Hậu kèm chiếu.',
  'Rook interposition with counter-check': 'Che Xe kèm chiếu phản đòn',
  'Qb6+ checks your king. Interpose on e3 to check Ke8!':
    'Qb6+ đang chiếu Vua bạn. Hãy kéo Xe vào e3 che chiếu và phản chiếu Vua e8!',
  'Re3+ blocks Qb6+ and counter-checks Ke8, forcing Black to give up the queen on e3 or e6.':
    'Re3+ cản Qb6+ và chiếu ngược Ke8, buộc Đen phải nộp Hậu trên e3 hoặc e6.',

  // 17. Undermining
  Undermining: 'Phá hủy quân bảo vệ (Undermining)',
  'Remove the defending piece': 'Triệt tiêu quân đang làm chỗ dựa',
  'Undermining directly captures the defender holding a critical piece or square together, causing the remaining defenses to collapse.':
    'Đòn phá hủy quân bảo vệ ăn thẳng quân đang giữ một mắt xích trọng yếu, khiến toàn bộ hệ thống phòng thủ còn lại sụp đổ.',
  'Remove the knight guarding d5': 'Loại bỏ con Mã đang giữ d5',
  'Black’s d5-bishop relies on Nf6. Capture that defender first.':
    'Tượng d5 của Đen đang dựa vào Mã f6. Hãy tiêu diệt quân bảo vệ đó trước.',
  'Bxf6! Eliminating the f6-knight undermines the d5-bishop, leaving Black unable to hold it against Rd1.':
    'Bxf6! Loại bỏ Mã f6 làm sụp chỗ dựa của Tượng d5, khiến Đen không giữ nổi nó trước Rd1.',
  'Capture the knight defending d4': 'Bắt Mã đang bảo vệ d4',
  'Take out the c6-knight so the bishop on d4 loses its guard.':
    'Khử Mã c6 để Tượng ở d4 mất chỗ dựa.',
  'Bxc6! Removing the knight leaves Bd4 hanging to Rd1.':
    'Bxc6! Loại bỏ Mã khiến Tượng d4 treo lơ lửng trước mặt Xe d1.',
  'Undermining the back rank': 'Phá hủy hàng ngang cuối',
  'Remove one rook to overload and break the back rank.':
    'Đổi bớt một Xe để làm quá tải và bẻ gãy hàng ngang cuối.',
  'Rxc8 removes a key back-rank defender, leading to Re8+ and mate.':
    'Rxc8 loại bỏ quân phòng thủ hàng ngang chủ chốt, mở đường cho Re8+ và chiếu hết.',
  'Eliminate the knight guarding h7': 'Khử Mã đang bảo vệ ô h7',
  'Nf6 guards h7 against Qxh7#. Remove that defender!':
    'Mã f6 đang giữ ô h7 trước mối đe Qxh7#. Hãy loại bỏ nó!',
  'Bxf6! Taking with Bxf6 walks into Qxh7#, while g6 drops the e7-bishop.':
    'Bxf6! Nếu ăn lại Bxf6 thì dính Qxh7#, còn đẩy g6 sẽ mất Tượng e7.',
  'Nf6 helps protect the d5-knight. Eliminate that defender first!':
    'Mã f6 đang góp phần giữ Mã d5. Hãy tiêu diệt quân bảo vệ đó trước!',
  'Bxf6! After gxf6, Black loses the d5-knight to Rxd5 (or Nxd5).':
    'Bxf6! Sau gxf6, Đen mất Mã d5 vào tay Rxd5 hoặc Nxd5.',

  // 18. Clearance
  Clearance: 'Đòn dọn đường (Clearance)',
  'Get out of the way!': 'Nhường chỗ cho đòn quyết định!',
  'Clearance moves or sacrifices one of your own pieces off a crucial square, rank, file, or diagonal so another piece can step in decisively.':
    'Đòn dọn đường đưa (hoặc thí) một quân của chính bạn rời khỏi ô, cột, hàng hoặc đường chéo trọng yếu để quân mạnh hơn tiến vào tung đòn kết liễu.',
  'Rook vacates h7 for the queen': 'Xe nhường ô h7 cho Hậu chiếu hết',
  'Your rook on h7 stands in your queen’s way. Clear h7 with check!':
    'Xe h7 đang chắn đường Hậu của bạn. Hãy dọn khỏi h7 kèm nước chiếu!',
  'Rh8+! After Kxh8, h7 is clear for Qh7#, guarded by the g5-knight.':
    'Rh8+! Sau Kxh8, ô h7 đã thông thoáng cho Qh7# được Mã g5 bảo vệ.',
  'Rook clears a8 so the pawn promotes': 'Xe dạt khỏi a8 cho Tốt phong cấp',
  'Your a8-rook blocks promotion while Qb6 watches b8. Clear a8 with check!':
    'Xe a8 đang cản đường phong cấp trong khi Qb6 canh chừng b8. Hãy dọn ô a8 kèm chiếu!',
  'Rxf8+! Kxf8 clears the promotion square so a8=Q+ wins a full knight ahead.':
    'Rxf8+! Kxf8 làm trống ô phong cấp để a8=Q+ thắng lời hẳn một Mã.',
  'Knight clears the e-file with check': 'Mã dọn cột e kèm nước chiếu',
  'Your e4-knight blocks Qe2 and Re1 on the e-file. Vacate e4 with check!':
    'Mã e4 đang chắn đường Qe2 và Re1 trên cột e. Hãy rời e4 kèm nước chiếu!',
  'Nf6+! Clearing the e-file unleashes Qe2 and Re1 against e8, winning a full rook.':
    'Nf6+! Dọn thông cột e giải phóng Qe2 và Re1 đánh thẳng xuống e8, thắng nguyên một Xe.',
  'Knight clears the long diagonal with check': 'Mã dọn đường chéo lớn kèm nước chiếu',
  'Ne4 stands between Bb2 and Qa1 along the long diagonal. Clear e4 with check!':
    'Mã e4 đang chắn giữa Bb2 và Qa1 trên đường chéo lớn. Hãy rời e4 kèm chiếu!',
  'Nf6+! Moving the knight clears Bb2 and Qa1 onto the h8-diagonal—even Qxf6 drops to Bxf6.':
    'Nf6+! Chạy Mã mở thông đường chéo h8 cho cả Bb2 và Qa1 — kể cả Qxf6 cũng thua ngay trước Bxf6.',
  'Knight vacates d5 to open the d-file': 'Mã rời d5 mở thông cột d',
  'Your knight on d5 blocks the d-file battery of Qd4 and Rd1. Clear it with tempo!':
    'Mã d5 đang chắn pháo đài Qd4 + Rd1 trên cột d. Hãy dọn đường có lợi thế thời cơ!',
  'Nf6+ opens Rd1 and Qd4 down the d-file toward d6; Qxf6 drops the queen to Qxf6.':
    'Nf6+ mở đường cho Rd1 và Qd4 chĩa xuống d6; nếu Qxf6 ăn Mã sẽ mất Hậu trước Qxf6.',
};
