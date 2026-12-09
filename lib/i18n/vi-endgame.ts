/** Vietnamese for the endgame curriculum (lib/endgame/catalog.ts) and its drill screen. */
export const viEndgame: Record<string, string> = {
  // Families
  'Basic checkmates': 'Chiếu hết cơ bản',
  'Force mate with queen, rook, two rooks, two bishops, or bishop and knight.':
    'Chiếu hết bằng Hậu, Xe, hai Xe, hai Tượng, hoặc Tượng và Mã.',
  'King and pawn endings': 'Tàn cuộc Vua và Tốt',
  'Opposition, key squares, the rule of the square and passed pawns.':
    'Đối vương, ô then chốt, quy tắc hình vuông và Tốt thông.',
  'Rook endings': 'Tàn cuộc Xe',
  'Lucena, Philidor, Vancura and cutting off the king.': 'Thế Lucena, thế Philidor, thế Vancura và cắt Vua.',
  'Queen endings': 'Tàn cuộc Hậu',
  'Queen against a pawn on the seventh rank, and queen against rook.':
    'Hậu đấu Tốt ở hàng bảy, và Hậu đấu Xe.',
  'Minor piece endings': 'Tàn cuộc quân nhẹ',
  'The wrong bishop, the knight against a rook pawn, opposite-coloured bishops.':
    'Tượng sai màu, Mã đấu Tốt biên, Tượng khác màu.',
  'Rook against minor piece': 'Xe đấu quân nhẹ',
  'Holding a rook with a bishop: the safe corner.': 'Cầm hoà Xe bằng Tượng: góc an toàn.',

  // Basic checkmates
  'Mate with king and queen': 'Chiếu hết bằng Vua và Hậu',
  'The queen alone cannot mate. Use it to box the king in, push it to the edge, then bring your own king to help.':
    'Một mình Hậu không chiếu hết được. Dùng Hậu nhốt Vua đối phương, dồn nó ra mép bàn cờ, rồi đưa Vua mình lên hỗ trợ.',
  'Put the queen a knight’s move away from the enemy king. The king keeps a few squares, but each queen move shrinks its box.':
    'Đặt Hậu cách Vua đối phương một bước Mã. Vua đối phương vẫn còn vài ô, nhưng mỗi nước Hậu lại thu hẹp vùng của nó.',
  'Beware of stalemate: a king with no legal move that is not in check means a draw. Always leave it one square until your king arrives.':
    'Cẩn thận hết nước (pat): Vua không bị chiếu mà không còn nước đi hợp lệ là hoà. Luôn chừa cho nó một ô cho tới khi Vua mình đến nơi.',
  'Once the king is on the edge, walk your king up next to it, then mate with the queen protected by the king.':
    'Khi Vua đối phương đã ở mép bàn cờ, đưa Vua mình lên sát nó, rồi chiếu hết bằng Hậu có Vua bảo vệ.',
  'Mate with king and rook': 'Chiếu hết bằng Vua và Xe',
  'The rook cuts the king off along a file or rank; your king does the pushing. Checking only when the kings face each other gains a rank each time.':
    'Xe cắt Vua đối phương theo cột hoặc hàng, còn Vua mình làm nhiệm vụ dồn. Chỉ chiếu khi hai Vua đối mặt nhau, mỗi lần như vậy đẩy lùi được một hàng.',
  'First cut the king off. Rh5+ drives it up the board, or quiet moves such as Rh4 keep the fence while your king comes up.':
    'Trước hết hãy cắt Vua đối phương. Rh5+ đẩy nó lên phía trên, hoặc các nước êm như Rh4 giữ nguyên hàng rào trong khi Vua mình tiến lên.',
  'Bring your king opposite the enemy king. When the kings stand face to face, a rook check pushes the king back one rank.':
    'Đưa Vua mình đối diện Vua đối phương. Khi hai Vua đứng đối mặt, một nước chiếu bằng Xe đẩy lùi nó thêm một hàng.',
  'If the kings are not facing each other, make a waiting move with the rook along its rank to pass the move.':
    'Nếu hai Vua chưa đối mặt, đi một nước chờ bằng Xe dọc theo hàng của nó để nhường lượt.',
  'The ladder mate with two rooks': 'Chiếu hết kiểu bậc thang bằng hai Xe',
  'Two rooks mate without the king’s help: one guards a rank, the other checks on the next, and the king climbs down the ladder to the edge.':
    'Hai Xe chiếu hết mà không cần Vua giúp: một Xe khoá một hàng, Xe kia chiếu ở hàng kế tiếp, và Vua đối phương bị đẩy xuống từng bậc tới mép bàn cờ.',
  'One rook takes away a rank, the other gives check on the rank beyond. Then they swap roles, one rank at a time.':
    'Một Xe khoá một hàng, Xe kia chiếu ở hàng tiếp theo. Rồi hai Xe đổi vai, mỗi lần một hàng.',
  'If the king walks up to a rook, move that rook to the far side of the board on the same rank, out of reach, and carry on.':
    'Nếu Vua đối phương tiến sát một Xe, chuyển Xe đó sang phía xa của bàn cờ trên cùng hàng, ngoài tầm với, rồi tiếp tục.',
  'Mate with two bishops': 'Chiếu hết bằng hai Tượng',
  'Side by side, the two bishops build a wall on two diagonals. With your king close behind it, drive the defender into any corner.':
    'Đứng cạnh nhau, hai Tượng dựng một bức tường trên hai đường chéo. Với Vua mình theo sát phía sau, dồn Vua đối phương vào một góc bất kỳ.',
  'Keep the bishops next to each other: together they cover a band of squares the king cannot cross.':
    'Giữ hai Tượng cạnh nhau: cùng nhau chúng khống chế một dải ô mà Vua đối phương không vượt qua được.',
  'Your king must join in. Without it the bishops alone only check and lose ground.':
    'Vua mình phải tham gia. Thiếu Vua, hai Tượng chỉ chiếu suông và đánh mất thế.',
  'In the corner, watch for stalemate: give the king one free square until the final check.':
    'Ở trong góc, cẩn thận hết nước: chừa cho Vua đối phương một ô trống cho tới nước chiếu cuối cùng.',
  'Mate with bishop and knight': 'Chiếu hết bằng Tượng và Mã',
  'The hardest basic mate. It is only possible in a corner of the bishop’s colour, and it can take more than thirty moves, so there is no time to wander.':
    'Thế chiếu hết cơ bản khó nhất. Chỉ chiếu hết được ở góc cùng màu với Tượng, và có thể mất hơn ba mươi nước, nên không có thời gian để đi lòng vòng.',
  'Your bishop runs on light squares, so the mating corners are h1 and a8.':
    'Tượng của bạn đi ô trắng, nên các góc chiếu hết là h1 và a8.',
  'First push the king to the edge with all three pieces working together.':
    'Trước hết dồn Vua đối phương ra mép bàn cờ, cả ba quân cùng phối hợp.',
  'If it escapes to a dark corner, drive it along the edge towards the light corner: the knight and bishop take turns covering the squares it needs.':
    'Nếu nó chạy vào góc ô đen, lùa nó dọc theo mép về phía góc ô trắng: Mã và Tượng thay nhau khống chế những ô nó cần.',

  // King and pawn
  'King on the sixth rank': 'Vua ở hàng sáu',
  'With your king on the sixth rank in front of a centre pawn, the win does not depend on who has the move.':
    'Khi Vua mình đứng ở hàng sáu, trước một Tốt trung tâm, thì thắng bất kể bên nào đến lượt đi.',
  'Step to the side with Kd6 or Kf6. Your king keeps control of the squares in front of the pawn.':
    'Bước sang bên bằng Kd6 hoặc Kf6. Vua mình vẫn khống chế các ô phía trước Tốt.',
  'Push the pawn only when your king guards its next square. A pawn push that gives up the opposition can let the black king back in front.':
    'Chỉ đẩy Tốt khi Vua mình bảo vệ ô tiếp theo của nó. Một nước đẩy Tốt làm mất thế đối vương có thể để Vua Đen quay lại chặn trước Tốt.',
  'Key squares: the road to the win': 'Ô then chốt: con đường đến chiến thắng',
  'For a pawn that has not crossed the middle, the key squares are two ranks in front of it. If your king reaches one, the pawn queens.':
    'Với Tốt chưa qua giữa bàn cờ, các ô then chốt nằm trước nó hai hàng. Nếu Vua mình chiếm được một ô trong số đó, Tốt sẽ phong cấp.',
  'For the e2 pawn the key squares are d4, e4 and f4. Reach one of them with your king before you push.':
    'Với Tốt e2, các ô then chốt là d4, e4 và f4. Đưa Vua mình tới một trong các ô đó trước khi đẩy Tốt.',
  'King first, pawn later. An early pawn push only makes the key squares harder to reach.':
    'Vua đi trước, Tốt đi sau. Đẩy Tốt sớm chỉ khiến các ô then chốt khó với tới hơn.',
  'The square of the pawn': 'Quy tắc hình vuông',
  'A passed pawn is running and your king has to catch it. No need to count: picture the square from the pawn to its queening square.':
    'Một Tốt thông đang chạy và Vua bạn phải đuổi kịp nó. Không cần đếm nước: hãy hình dung hình vuông từ Tốt đến ô phong cấp của nó.',
  'The pawn on b4 has a square with corners b4, b8, f8 and f4. Your king stands on its corner f4.':
    'Tốt b4 có hình vuông với bốn góc b4, b8, f8 và f4. Vua bạn đang đứng ở góc f4.',
  'Step inside the square and stay inside: only Ke4 and Ke5 do it. Every other move loses the race.':
    'Bước vào trong hình vuông và ở lại đó: chỉ có Ke4 và Ke5. Mọi nước khác đều thua cuộc đua.',
  'Each pawn push shrinks the square, and your king follows it, all the way to the pawn.':
    'Mỗi lần Tốt tiến, hình vuông thu nhỏ lại, và Vua bạn bám theo cho đến khi bắt được Tốt.',
  'Defending king against king and pawn': 'Phòng thủ Vua đấu Vua và Tốt',
  'Stay in front of the pawn and take the opposition when the white king comes close. Then it cannot reach a key square.':
    'Đứng chặn trước Tốt và giành thế đối vương khi Vua Trắng tiến lại gần. Khi đó nó không thể chiếm ô then chốt.',
  'Head for the squares in front of the pawn. Kd4, Ke4 and Ke5 are all fine now.':
    'Hướng về các ô phía trước Tốt. Lúc này Kd4, Ke4 và Ke5 đều được.',
  'When the pawn reaches the sixth rank, keep your king on the queening square or right next to it. Against the pawn on the seventh, step back so that White must stalemate you or give up the pawn.':
    'Khi Tốt lên hàng sáu, giữ Vua ở ô phong cấp hoặc ngay cạnh nó. Khi Tốt lên hàng bảy, lùi Vua sao cho Trắng chỉ còn cách làm bạn hết nước hoặc bỏ Tốt.',
  'The rook pawn corner': 'Góc của Tốt biên',
  'Against a rook pawn the defender only needs to reach the queening corner. The king cannot be driven out of it.':
    'Trước Tốt biên, bên phòng thủ chỉ cần đưa Vua vào góc phong cấp. Không ai đuổi được Vua ra khỏi đó.',
  'Keep your king in the h8 corner or right next to it: Kg7, Kh7 and Kg8 all hold.':
    'Giữ Vua ở góc h8 hoặc ngay cạnh nó: Kg7, Kh7 và Kg8 đều giữ được hoà.',
  'White can only shuttle or stalemate you. A rook pawn and a king alone never win against a king in the corner.':
    'Trắng chỉ có thể đi qua đi lại hoặc làm bạn hết nước. Vua và Tốt biên không bao giờ thắng được Vua đã vào góc.',
  'The Réti manoeuvre': 'Thế Réti',
  'A famous study: White’s king looks hopelessly far from both pawns, yet one diagonal path chases two goals at once.':
    'Một bài nghiên cứu nổi tiếng: Vua Trắng tưởng như ở quá xa cả hai Tốt, nhưng một đường đi chéo lại theo đuổi hai mục tiêu cùng lúc.',
  'Kg7 is the only move. Going diagonally, the king heads for the h-pawn’s square and towards its own pawn at the same time.':
    'Kg7 là nước duy nhất. Đi theo đường chéo, Vua vừa tiến vào hình vuông của Tốt h vừa tiến về phía Tốt của mình.',
  'If Black chases the h-pawn, your king supports c6 and promotes it. If Black takes c6, your king has stepped into the h-pawn’s square.':
    'Nếu Đen đẩy Tốt h, Vua bạn hỗ trợ Tốt c6 phong cấp. Nếu Đen bắt Tốt c6, Vua bạn đã kịp vào hình vuông của Tốt h.',
  'The outside passed pawn': 'Tốt thông xa',
  'A passed pawn far from the other pawns is a decoy. The enemy king has to chase it, and your king takes the pawns it left behind.':
    'Tốt thông nằm xa các Tốt khác là một mồi nhử. Vua đối phương phải đuổi theo nó, còn Vua bạn ăn những Tốt bị bỏ lại.',
  'Your a-pawn is passed. Bring your king towards the kingside pawns while the a-pawn waits.':
    'Tốt a của bạn là Tốt thông. Đưa Vua về phía các Tốt cánh Vua trong khi Tốt a chờ thời.',
  'When the black king is busy with the a-pawn, your king eats f5 and walks in with the f-pawn.':
    'Khi Vua Đen bận chặn Tốt a, Vua bạn ăn Tốt f5 rồi cùng Tốt f tiến lên.',
  'The protected passed pawn': 'Tốt thông được bảo vệ',
  'A passed pawn protected by another pawn ties the enemy king down: it can never leave the pawn’s square, and your king is free to roam.':
    'Tốt thông được một Tốt khác bảo vệ sẽ trói chân Vua đối phương: nó không bao giờ được rời hình vuông của Tốt, còn Vua bạn tự do hoạt động.',
  'The black king must keep an eye on the c4 pawn. Meanwhile your king walks over to the b4 pawn and wins it.':
    'Vua Đen phải canh chừng Tốt c4. Trong lúc đó Vua bạn đi tới Tốt b4 và ăn nó.',
  'Every king move keeps the win here; what matters is where the king goes next. Never leave c4 hanging.':
    'Ở đây nước Vua nào cũng giữ được thắng; điều quan trọng là Vua đi đâu tiếp theo. Đừng bao giờ để Tốt c4 không được bảo vệ.',
  'Two connected passed pawns': 'Hai Tốt thông liên kết',
  'Two connected passed pawns protect each other. When the king blocks one, the other advances with support.':
    'Hai Tốt thông liên kết bảo vệ lẫn nhau. Khi Vua chặn một Tốt, Tốt kia tiến lên có hỗ trợ.',
  'Pawns side by side are strongest. When the king attacks one, push the other so that they protect each other.':
    'Hai Tốt đứng ngang hàng là mạnh nhất. Khi Vua tấn công một Tốt, đẩy Tốt kia lên để chúng bảo vệ nhau.',
  'Your king can walk up too, but the pawns hold on their own: the black king cannot take either without letting the other queen.':
    'Vua bạn cũng có thể tiến lên, nhưng hai Tốt tự đứng vững: Vua Đen không thể ăn Tốt nào mà không để Tốt kia phong cấp.',

  // Rook endings
  'The Lucena position': 'Thế Lucena',
  'The most important winning position in rook endings. Your king is stuck in front of its pawn; the plan is to free it and shield it from checks by building a bridge.':
    'Thế thắng quan trọng nhất trong tàn cuộc Xe. Vua bạn bị kẹt trước Tốt của mình; kế hoạch là giải phóng nó và che chắn nó khỏi các nước chiếu bằng cách bắc cầu.',
  'Check the black king one file further away: Rd1+ cuts it off from the pawn.':
    'Chiếu để đẩy Vua Đen ra xa thêm một cột: Rd1+ cắt nó khỏi Tốt.',
  'Then bring your rook to the fourth rank. When the king walks out and the checks begin, the rook blocks them: that is the bridge.':
    'Sau đó đưa Xe lên hàng bốn. Khi Vua bước ra và đối phương bắt đầu chiếu liên tục, Xe sẽ chặn các nước chiếu: đó chính là cây cầu.',
  'The Philidor position': 'Thế Philidor',
  'The basic draw with rook against rook and pawn. Keep your rook on the third rank from the defender’s side until the pawn advances, then check from behind.':
    'Thế hoà cơ bản của Xe đấu Xe và Tốt. Giữ Xe ở hàng thứ ba tính từ phía bên phòng thủ cho tới khi Tốt tiến lên, rồi chiếu từ phía sau.',
  'Your rook on the sixth rank stops the white king from coming forward.':
    'Xe của bạn ở hàng sáu ngăn Vua Trắng tiến lên.',
  'As soon as the pawn steps to e6, the white king has no shelter left: swing your rook to the first rank and check it from behind.':
    'Ngay khi Tốt tiến lên e6, Vua Trắng hết chỗ trú: chuyển Xe về hàng một và chiếu từ phía sau.',
  'Cutting off the king': 'Cắt Vua',
  'Cutting the defending king off from your pawn by a file is often enough to win. The rook takes the file, and the king and pawn advance behind it.':
    'Cắt Vua bên phòng thủ khỏi Tốt của bạn một cột thường đủ để thắng. Xe chiếm cột đó, còn Vua và Tốt tiến lên phía sau.',
  'Keep the black king away from the e-pawn. Rh5, Rd1+ and quiet rook moves along the first rank all keep the win.':
    'Giữ Vua Đen tránh xa Tốt e. Rh5, Rd1+ và các nước Xe êm dọc hàng một đều giữ được thắng.',
  'Escort the pawn with your king; push it once the king protects the squares in front.':
    'Dùng Vua hộ tống Tốt; chỉ đẩy Tốt khi Vua đã bảo vệ các ô phía trước.',
  'The Vancura position': 'Thế Vancura',
  'Against a rook pawn with its rook in front, the defence keeps the white rook tied to the pawn and the white king exposed to checks.':
    'Trước Tốt biên có Xe đứng phía trước, bên phòng thủ trói Xe Trắng vào Tốt và giữ cho Vua Trắng luôn bị chiếu.',
  'Keep the white rook tied to the a-pawn. Rb1, Rc1, Rd1, Re1 or a check such as Ra2+ all hold now.':
    'Giữ Xe Trắng bị trói vào Tốt a. Lúc này Rb1, Rc1, Rd1, Re1 hoặc một nước chiếu như Ra2+ đều giữ được hoà.',
  'Attack the pawn from the side so the white rook cannot leave it, and check the white king from behind as soon as it comes to help.':
    'Tấn công Tốt từ cạnh bên để Xe Trắng không thể rời nó, và chiếu Vua Trắng từ phía sau ngay khi nó đến hỗ trợ.',
  'Rook against an advanced pawn': 'Xe đấu Tốt đã tiến xa',
  'A rook beats a lone pawn only when the attacking king arrives in time. Count the tempi: your king must race towards the pawn now.':
    'Xe chỉ thắng được một Tốt đơn độc khi Vua bên tấn công kịp tới. Hãy đếm nhịp: Vua bạn phải lao về phía Tốt ngay bây giờ.',
  'Only Kf2 and Kf1 win. Rook moves waste the one tempo your king needs.':
    'Chỉ Kf2 và Kf1 thắng. Đi Xe là phí mất đúng một nhịp mà Vua bạn cần.',
  'Then the rook stops the pawn from behind or from the side while your king closes in.':
    'Sau đó Xe chặn Tốt từ phía sau hoặc từ cạnh bên trong khi Vua bạn áp sát.',

  // Queen endings
  'Queen against a pawn on the seventh': 'Hậu đấu Tốt ở hàng bảy',
  'Against a knight or centre pawn on the seventh, the queen wins with checks that force the king in front of its pawn. Each time it blocks the pawn, your king steps closer.':
    'Trước Tốt cột b, g hoặc Tốt trung tâm ở hàng bảy, Hậu thắng bằng các nước chiếu buộc Vua đối phương đứng chắn trước Tốt của nó. Mỗi lần nó chặn Tốt, Vua bạn tiến thêm một bước.',
  'Check, or pin the pawn, so that the black king has to stand on b1, in front of its own pawn.':
    'Chiếu hoặc ghim Tốt để Vua Đen buộc phải đứng ở b1, chắn trước Tốt của chính nó.',
  'While the king blocks the pawn, use the free tempo to bring your king one step nearer. Repeat until your king helps take the pawn.':
    'Trong lúc Vua đối phương chặn Tốt, tận dụng nhịp rảnh để đưa Vua bạn lại gần thêm một bước. Lặp lại cho tới khi Vua bạn giúp ăn được Tốt.',
  'Queen against rook': 'Hậu đấu Xe',
  'The queen wins, but it takes technique: drive the king to the edge, separate the rook from it, and win the rook with a fork or a mate.':
    'Hậu thắng, nhưng cần kỹ thuật: dồn Vua ra mép bàn cờ, tách Xe khỏi Vua, rồi ăn Xe bằng đòn chĩa đôi hoặc chiếu hết.',
  'Watch for rook checks that set up stalemate or a skewer. Keep your king and queen coordinated.':
    'Cảnh giác các nước chiếu của Xe nhằm gài hết nước hoặc đòn xiên. Giữ Vua và Hậu phối hợp chặt chẽ.',
  'Drive the king to the edge; when the rook has to leave the king, a queen fork wins it.':
    'Dồn Vua ra mép; khi Xe buộc phải rời Vua, một đòn chĩa đôi của Hậu sẽ ăn được Xe.',

  // Minor pieces
  'The wrong bishop': 'Tượng sai màu',
  'With a rook pawn and a bishop that does not control the queening square, the defender draws by reaching the corner.':
    'Với Tốt biên và một Tượng không khống chế ô phong cấp, bên phòng thủ cầm hoà bằng cách đưa Vua vào góc.',
  'h8 is a dark square and the white bishop is light-squared: it can never drive your king out of the corner.':
    'h8 là ô đen còn Tượng Trắng đi ô trắng: nó không bao giờ đuổi được Vua bạn ra khỏi góc.',
  'Head for h8 and stay there. Any king move now keeps the draw; later, never let the white king shut you out of the corner.':
    'Tiến về h8 và ở lại đó. Lúc này nước Vua nào cũng giữ hoà; về sau, đừng để Vua Trắng chặn bạn khỏi góc.',
  'Knight against a rook pawn': 'Mã đấu Tốt biên',
  'A knight can stop a rook pawn if it reaches a square in front of it. Checks gain the tempo the knight needs.':
    'Mã có thể chặn Tốt biên nếu kịp tới một ô phía trước nó. Các nước chiếu giúp Mã giành được nhịp cần thiết.',
  'Na2+ or Nd3+ comes with check, so the knight reaches the pawn’s path in time.':
    'Na2+ hoặc Nd3+ đều kèm nước chiếu, nhờ đó Mã kịp tới đường đi của Tốt.',
  'Keep the knight on squares that cover a2 or a1. Bring your king over as well.':
    'Giữ Mã ở những ô khống chế a2 hoặc a1. Đồng thời đưa Vua bạn tới.',
  'Opposite-coloured bishops fortress': 'Pháo đài Tượng khác màu',
  'With bishops of opposite colours, a pawn up is often not enough. Blockade the pawn on squares of your bishop’s colour and it can never pass.':
    'Với Tượng khác màu, hơn một Tốt thường chưa đủ để thắng. Phong toả Tốt trên những ô cùng màu với Tượng của bạn, và nó không bao giờ qua được.',
  'The d-pawn must cross d4, a dark square, then the light squares d3 and d1. Your bishop controls the light squares.':
    'Tốt d phải đi qua d4 là ô đen, rồi các ô trắng d3 và d1. Tượng của bạn khống chế các ô trắng.',
  'Keep your king in front of the pawn and your bishop on the light diagonals; the black bishop cannot challenge it.':
    'Giữ Vua bạn chắn trước Tốt và Tượng trên các đường chéo ô trắng; Tượng Đen không thể tranh chấp với nó.',

  // Rook vs minor
  'Rook against bishop: the safe corner': 'Xe đấu Tượng: góc an toàn',
  'Rook against bishop is usually a draw. The defending king goes to the corner that the bishop does not control, where mating threats turn into stalemate.':
    'Xe đấu Tượng thường là hoà. Vua bên phòng thủ chạy vào góc mà Tượng không khống chế, nơi các đòn dọa chiếu hết biến thành hết nước.',
  'Your bishop is dark-squared, so the safe corners are a8 and h1, the light ones.':
    'Tượng của bạn đi ô đen, nên các góc an toàn là a8 và h1, hai góc ô trắng.',
  'Keep the bishop safe from forks and skewers, close to your king. Bishop moves such as Bc3 and Be3 are fine now.':
    'Giữ Tượng gần Vua để tránh đòn chĩa đôi và đòn xiên. Lúc này các nước Tượng như Bc3 và Be3 đều được.',
};
