// Vietnamese text for the library courses. English is the source, in scripts/library/courses/*.ts;
// comments are matched by their English text, so an edited idea there must be translated again here
// (lib/chess/__tests__/libraryVi.test.ts fails until it is).

export const COURSE_TEXT_VI: Record<string, { description: string; summary: string }> = {
  "course_caro_kann": {
    description: "Phản hồi vững chắc trước 1.e4, cấu trúc Tốt lành mạnh: ...d5 tranh trung tâm ngay, và Tượng ô trắng được đưa ra ngoài trước khi đi ...e6.",
    summary: "Gặp biến Cổ điển (3.Nc3/3.Nd2 dxe4 4.Nxe4), bạn đi 4...Bf5 để đổi con Tượng khó phát huy và dựng thế ...c6/...e6. Gặp biến Tiến Tốt, bạn phát triển ...Bf5, ...e6 rồi phá bằng ...c5. Biến Đổi quân và Tấn công Panov dẫn tới cấu trúc đối xứng hoặc Tốt cô lập, nơi bạn nắm các kế hoạch tiêu chuẩn. Biến Hai Mã và các nước thứ hai khác được bao quát theo cách các kiện tướng đối phó.",
  },
  "course_catalan": {
    description: "Phát triển Tượng Vua kiểu fianchetto khi gặp ...e6 và ép trên đường chéo dài. Cách Kramnik và Carlsen vắt kiệt Gambit Hậu Từ chối.",
    summary: "Ở Catalan Mở, Đen ăn ở c4 và bạn lấy lại Tốt bằng Qc2 hoặc Qa4 trong khi Tượng g2 nhắm vào b7. Ở Catalan Đóng, bạn hoàn tất phát triển và lấn không gian bằng Qc2, Rd1 và e4. Gặp ...Bb4+, bạn che bằng Bd2 và duy trì sức ép. Các biến đi theo thực tiễn của kiện tướng tới lúc kế hoạch đã định hình.",
  },
  "course_english": {
    description: "Kiểm soát d5 từ cánh, fianchetto Tượng Vua và tự chọn cấu trúc. Một hệ thống linh hoạt, có thể chuyển sang nhiều khai cuộc theo điều kiện của bạn.",
    summary: "Gặp 1...e5, bạn chơi Sicilian đảo màu với Nc3, g3 và Bg2. Gặp 1...c5, bạn đối phó với biến Đối xứng bằng cùng thế trận, còn gặp 1...Nf6 và 1...e6 bạn để ngỏ khả năng đi d4 về sau. Khoá học đi theo thực tiễn của kiện tướng và dừng lại khi cấu trúc Tốt và kế hoạch đã cố định.",
  },
  "course_italian": {
    description: "Giuoco Piano hiện đại: c3, d3, điều động Mã Hậu chậm rãi và một cuộc đấu thế cờ dài hơi. Vũ khí chính của giới cờ đỉnh cao ngày nay để đối phó 1...e5.",
    summary: "Gặp 3...Bc5, bạn dựng c3 và d3, nhập thành, đi a4 và Re1, và đưa Mã b1 theo đường d2-f1-g3; d3-d4 chỉ đến khi đã chuẩn bị. Gặp Phòng thủ Hai Mã 3...Nf6, bạn chọn nước êm 4.d3, tránh lý thuyết ép buộc của Fried Liver. Bạn học khi nào đột phá bằng d4 và khi nào hướng quân sang cánh Vua.",
  },
  "course_kings_indian": {
    description: "Để Trắng dựng trung tâm lớn, rồi đánh vào nó bằng ...e5 và tấn công bên cánh Vua. Lựa chọn giàu tính chiến đấu của Fischer, Kasparov và Radjabov.",
    summary: "Thế trận là ...Bg7, ...d6, ...O-O và ...e5 trước hầu hết mọi hệ thống. Khi Trắng đóng trung tâm bằng d5, bạn đi ...Ne7, ...Nd7 hoặc ...Ne8 và đẩy ...f5: cuộc đua Mar del Plata giữa đợt tràn quân bên cánh Vua của bạn và đòn phá c5 của Trắng. Trước các hệ thống Sämisch, Bốn Tốt, Averbakh và Fianchetto, các đòn phá ...e5 hoặc ...c5 vẫn áp dụng như vậy.",
  },
  "course_nimzo_indian": {
    description: "Ghim Mã c3, tranh ô e4 và sẵn sàng đổi Tượng lấy Mã để Trắng mang Tốt c chồng. Một trong những cách phòng thủ được đánh giá cao nhất trước 1.d4.",
    summary: "Gặp 4.Qc2 và 4.e3 (Rubinstein), bạn nhập thành và chọn giữa các thế trận ...d5, ...c5 và ...b6 theo thực tiễn của kiện tướng. Gặp 4.a3 (Sämisch) và Kmoch 4.f3, bạn nhắm tới ...c5 và ...d5 để đánh vào Tốt c4. Câu hỏi then chốt trong mọi biến: khi nào ăn ở c3, và cặp Tượng của Trắng hay cấu trúc tốt hơn của bạn có giá trị hơn.",
  },
  "course_queens_gambit": {
    description: "Hiến Tốt c để giành trung tâm. Bao quát Gambit Hậu Từ chối, Phòng thủ Slav và Gambit Hậu Chấp nhận theo cách các kiện tướng chơi.",
    summary: "Gặp Gambit Hậu Từ chối, bạn phát triển bằng Nc3, Nf3 và Bg5 hoặc Bf4, và nắm tấn công thiểu số trong cấu trúc Carlsbad. Gặp Slav, bạn giữ thế căng ở Tốt c bằng Nf3 và Nc3. Gặp Gambit Hậu Chấp nhận, bạn lấy lại Tốt bằng e3 và Bxc4 hoặc chiếm trung tâm bằng e4.",
  },
  "course_sicilian_classical": {
    description: "Toàn bộ Phòng thủ Sicilian cho bên Đen trong một khoá học: Najdorf và Rồng (Dragon) trước Sicilian Mở, cùng mọi hệ thống chống Sicilian mà Trắng thử, mỗi hệ thống là một chương.",
    summary: "Sau 2.Nf3 d6 3.d4 cxd4 4.Nxd4 Nf6 5.Nc3, bạn có hai hệ thống. Najdorf (5...a6) giữ mọi lựa chọn: ...e5 hoặc ...e6, trước Tấn công Anh, 6.Bg5, 6.Be2, 6.Bc4 và các nước khác. Biến Rồng (5...g6) đặt Tượng trên đường chéo dài và đua tấn công với Trắng ở hai cánh ngược nhau trong Tấn công Nam Tư. Moscow (3.Bb5+), 4.Qxd4, Alapin, Sicilian Đóng, Grand Prix và Smith-Morra là các chương của cùng khoá học, được đối phó theo cách các kiện tướng làm.",
  },
  "course_vienna": {
    description: "Phát triển Mã Hậu trước, giữ f2-f4 làm phương án dự trữ và lái ván cờ tránh xa Phòng thủ Petroff và Berlin.",
    summary: "Gặp 2...Nf6, bạn chơi Gambit Vienna 3.f4, mở cột f và lấn không gian bằng e5. Gặp 2...Nc6, Tượng ra c4 cùng d3 và Nge2 (hoặc Qg4 khi gặp ...Bc5); gặp 2...Bc5, Nf3 đánh vào e5. Các lựa chọn đi theo những gì kiện tướng chơi. Các biến dừng lại khi kế hoạch trung cuộc đã rõ.",
  },
};

/** Idea comments, English text to Vietnamese. */
export const IDEA_VI: Record<string, string> = {
  "The Caro-Kann prepares ...d5 with the c-pawn, so after an exchange on d5 Black recaptures with a pawn and keeps a firm centre. Unlike the French, the c8-bishop gets out before ...e6 closes it in.":
    "Caro-Kann chuẩn bị ...d5 bằng Tốt c, nên sau khi đổi ở d5, Đen ăn lại bằng Tốt và giữ trung tâm vững chắc. Khác với Phòng thủ Pháp, Tượng c8 ra ngoài trước khi ...e6 nhốt nó lại.",
  "Advance Variation. The bishop goes outside the pawn chain first, then ...e6. Black's lever is ...c5 against d4, the base of White's chain; ...Nc6, ...Qb6 and ...Ne7 add pressure on d4.":
    "Biến Tiến Tốt. Tượng ra ngoài chuỗi Tốt trước, rồi mới ...e6. Đòn phá của Đen là ...c5 nhắm vào d4, gốc chuỗi Tốt của Trắng; ...Nc6, ...Qb6 và ...Ne7 tăng sức ép lên d4.",
  "Short Variation (4.Nf3, 5.Be2): White develops quietly, castles and chooses c3 or Nbd2-b3. Black completes ...Nd7 and ...Ne7, often with ...h6 so the bishop can drop to h7 when Nh4 comes.":
    "Biến Short (4.Nf3, 5.Be2): Trắng phát triển nhẹ nhàng, nhập thành và chọn c3 hoặc Nbd2-b3. Đen hoàn tất ...Nd7 và ...Ne7, thường kèm ...h6 để Tượng lui về h7 khi Trắng đi Nh4.",
  "Against the Bayonet (5.g4) Black hits the centre at once: a wing attack is best met by a central counter. White's pawn advances leave weaknesses that ...c5 and ...Nc6 exploit.":
    "Gặp biến Bayonet (5.g4), Đen đánh vào trung tâm ngay: tấn công bên cánh tốt nhất nên đáp bằng phản công ở trung tâm. Các bước tiến Tốt của Trắng để lại điểm yếu mà ...c5 và ...Nc6 khai thác.",
  "Tal Variation (4.h4): White threatens g4 and h5 to trap the bishop. ...h5 stops the h-pawn; g5 becomes a hole, but the bishop stays safe and Black continues ...e6 and ...c5.":
    "Biến Tal (4.h4): Trắng dọa g4 và h5 để bắt Tượng. ...h5 chặn Tốt h; ô g5 thành ô yếu, nhưng Tượng an toàn và Đen tiếp tục ...e6 và ...c5.",
  "Classical Variation: the bishop develops with gain of time on the e4-knight. White chases it with Ng3 and h4-h5 to gain kingside space.":
    "Biến Cổ điển: Tượng phát triển và được nhịp nhờ đuổi Mã e4. Trắng đuổi Tượng bằng Ng3 và h4-h5 để lấn không gian bên cánh Vua.",
  "...h6 keeps a retreat on h7. After h5 Bh7 White's h5-pawn cramps g6 but can become a target later. Black trades light-squared bishops after Bd3 and has no bad piece.":
    "...h6 giữ đường lui về h7. Sau h5 Bh7, Tốt h5 của Trắng bó ô g6 nhưng về sau có thể thành mục tiêu. Đen đổi Tượng ô trắng khi Trắng đi Bd3 và không còn quân nào xấu.",
  "The main-line structure. Black develops ...Ngf6, ...Be7 or ...Qc7, often castles queenside when White does, and prepares ...c5 to challenge d4.":
    "Cấu trúc của biến chính. Đen phát triển ...Ngf6, ...Be7 hoặc ...Qc7, thường nhập thành cánh Hậu khi Trắng cũng làm vậy, và chuẩn bị ...c5 để tranh chấp d4.",
  "Exchange Variation: a symmetrical structure, but Black's c8-bishop is not blocked. Black develops ...Nc6, ...Nf6 and ...Bg4 and can aim for the minority attack ...b5-b4 on the queenside.":
    "Biến Đổi quân: cấu trúc đối xứng, nhưng Tượng c8 của Đen không bị chặn. Đen phát triển ...Nc6, ...Nf6 và ...Bg4, và có thể nhắm tới tấn công thiểu số ...b5-b4 bên cánh Hậu.",
  "Panov Attack: White accepts an isolated d-pawn after cxd5 in return for active pieces. Black blockades d5 with a knight and welcomes exchanges, which make the isolated pawn weaker.":
    "Tấn công Panov: Trắng chấp nhận Tốt d cô lập sau cxd5 để đổi lấy quân hoạt động. Đen phong toả d5 bằng Mã và hoan nghênh đổi quân, vì đổi quân làm Tốt cô lập yếu thêm.",
  "...Bb4 pins the c3-knight and adds control of e4 and d5. Black castles, plays ...Nc6 and ...Nxd5, and later puts a rook on the d-file.":
    "...Bb4 ghim Mã c3 và tăng kiểm soát e4, d5. Đen nhập thành, đi ...Nc6 và ...Nxd5, sau đó đặt Xe lên cột d.",
  "Two Knights: Black pins the f3-knight. After h3 Bxf3 Qxf3 e6 Black has a solid centre and quick development; White has the bishop pair and must avoid falling behind.":
    "Biến Hai Mã: Đen ghim Mã f3. Sau h3 Bxf3 Qxf3 e6, Đen có trung tâm vững và phát triển nhanh; Trắng có cặp Tượng và phải tránh bị tụt lại về phát triển.",
  "The Catalan. The bishop goes to g2 and presses the long diagonal towards d5 and b7. White is willing to give the c4-pawn for a lasting grip on the queenside and the light squares.":
    "Catalan. Tượng lên g2 và ép trên đường chéo dài về phía d5 và b7. Trắng sẵn sàng bỏ Tốt c4 để đổi lấy sự kiểm soát lâu dài bên cánh Hậu và trên các ô trắng.",
  "The Open Catalan. White develops first and wins the pawn back later with the queen or a knight. Black's problem piece is the c8-bishop, blocked by its own e6-pawn and facing the g2-bishop.":
    "Catalan Mở. Trắng phát triển trước và lấy lại Tốt sau bằng Hậu hoặc Mã. Quân khó chịu của Đen là Tượng c8, bị chính Tốt e6 chặn lại và phải đối mặt với Tượng g2.",
  "Qa4 pins the c6-knight and threatens Qxc4 at once, before Black can support the pawn with ...b5.":
    "Qa4 ghim Mã c6 và dọa Qxc4 ngay, trước khi Đen kịp giữ Tốt bằng ...b5.",
  "Black hits d4 with ...c5 but has not castled. Qa4 regains c4 with tempo, using the pin on the c6-knight and the open long diagonal.":
    "Đen đánh vào d4 bằng ...c5 nhưng chưa nhập thành. Qa4 lấy lại c4 và được nhịp, nhờ thế ghim Mã c6 và đường chéo dài đang mở.",
  "The main line of the Open Catalan. Qc2 recovers c4 and keeps an eye on e4. If Black prepares ...b5 to hold the pawn, a4 hits the chain from the side.":
    "Biến chính của Catalan Mở. Qc2 lấy lại c4 và để mắt tới e4. Nếu Đen chuẩn bị ...b5 để giữ Tốt, a4 đánh vào chuỗi Tốt từ bên cạnh.",
  "The check tries to lure the bishop to d2, where it blocks the b1-knight. Bd2 is the answer; if Black retreats with ...Be7, the extra moves change little and White keeps the usual plan.":
    "Nước chiếu nhằm dụ Tượng về d2, nơi nó chắn Mã b1. Đáp lại bằng Bd2; nếu Đen lui ...Be7, các nước thêm vào hầu như không thay đổi gì và Trắng giữ kế hoạch quen thuộc.",
  "Against ...c5 White gains space with d5. After ...exd5 cxd5 it is a Modern Benoni in which the g2-bishop is already on its best diagonal, a good version for White.":
    "Gặp ...c5, Trắng lấn không gian bằng d5. Sau ...exd5 cxd5 thế cờ là một Benoni Hiện đại trong đó Tượng g2 đã nằm trên đường chéo tốt nhất, một phiên bản có lợi cho Trắng.",
  "The Bogo-Indian move order. Bd2 offers the trade of dark-squared bishops; Black usually keeps the tension with ...Qe7 or ...a5 and plays for a solid dark-square set-up.":
    "Thứ tự nước của Phòng thủ Bogo-Ấn. Bd2 đề nghị đổi Tượng ô đen; Đen thường giữ thế căng bằng ...Qe7 hoặc ...a5 và chơi theo thế trận vững chắc trên các ô đen.",
  "The English. White controls d5 from the flank and keeps the centre pawns flexible. Many lines transpose to 1.d4 openings; the course follows them where master practice goes.":
    "Khai cuộc Anh. Trắng kiểm soát d5 từ cánh và giữ các Tốt trung tâm linh hoạt. Nhiều biến chuyển sang các khai cuộc 1.d4; khoá học đi theo chúng khi thực tiễn kiện tướng đi theo hướng đó.",
  "Against 1...e5 the English is a Sicilian with colours reversed and a tempo more. Nc3, g3 and Bg2 aim at d5 and the long diagonal.":
    "Gặp 1...e5, khai cuộc Anh là một Sicilian đảo màu và hơn một nhịp. Nc3, g3 và Bg2 nhắm vào d5 và đường chéo dài.",
  "The Four Knights English. After g3 and Bg2, a Black ...d5 is met by cxd5 and pressure on the d5-knight; the pin ...Bb4 is harmless once White has castled.":
    "Khai cuộc Anh Bốn Mã. Sau g3 và Bg2, nếu Đen đi ...d5 thì Trắng đáp cxd5 và ép Mã d5; thế ghim ...Bb4 vô hại khi Trắng đã nhập thành.",
  "An Open Sicilian with colours reversed: Black has the central space, White an extra tempo. Bg2 and O-O pile up on the long diagonal against the d5-knight and b7.":
    "Một Sicilian Mở đảo màu: Đen có không gian trung tâm, Trắng hơn một nhịp. Bg2 và O-O dồn sức ép trên đường chéo dài vào Mã d5 và b7.",
  "The Closed English. White plays Bg2 and d3, then expands on the queenside with Rb1, a3 and b4, while Black looks for play on the kingside with ...f5.":
    "Khai cuộc Anh Đóng. Trắng đi Bg2 và d3, rồi lấn bên cánh Hậu bằng Rb1, a3 và b4, trong khi Đen tìm phản công bên cánh Vua bằng ...f5.",
  "Against ...e6 and ...d5, d4 transposes to the Queen's Gambit Declined, the most testing way to meet Black's set-up.":
    "Gặp ...e6 và ...d5, d4 chuyển sang Gambit Hậu Từ chối, cách thử thách nhất với thế trận của Đen.",
  "The Exchange QGD. The structure is fixed; White plans the minority attack (b4-b5 against the c6-pawn) or a central push with f3 and e4.":
    "Gambit Hậu Từ chối biến Đổi quân. Cấu trúc đã cố định; Trắng lên kế hoạch tấn công thiểu số (b4-b5 nhắm vào Tốt c6) hoặc đẩy trung tâm bằng f3 và e4.",
  "The Symmetrical English. White keeps both d4 and g3 in reserve and picks the plan after Black has placed the knights.":
    "Khai cuộc Anh Đối xứng. Trắng giữ cả d4 lẫn g3 làm phương án dự trữ và chọn kế hoạch sau khi Đen đã đặt Mã.",
  "Against 1...g6 White takes the centre with d4 and then e4, before Black can contest it with ...Bg7 and ...c5.":
    "Gặp 1...g6, Trắng chiếm trung tâm bằng d4 rồi e4, trước khi Đen kịp tranh chấp bằng ...Bg7 và ...c5.",
  "e3 defends c4 calmly: if Black takes on c4, Bxc4 regains the pawn at once. The game becomes a quiet Slav structure with White's pieces developed naturally.":
    "e3 bình tĩnh bảo vệ c4: nếu Đen ăn ở c4, Bxc4 lấy lại Tốt ngay. Ván cờ thành cấu trúc Slav êm ả, các quân Trắng phát triển tự nhiên.",
  "The bishop aims at f7, the square only the king defends. White does not rush: the plan is c3 and d3, castling, and a d3-d4 break once the pieces support it.":
    "Tượng nhắm vào f7, ô chỉ có Vua bảo vệ. Trắng không vội: kế hoạch là c3 và d3, nhập thành, rồi đột phá d3-d4 khi các quân đã hỗ trợ.",
  "c3 prepares d4 to take the centre, and gives the bishop a retreat on b3 or c2 if Black plays ...Na5.":
    "c3 chuẩn bị d4 để chiếm trung tâm, và cho Tượng đường lui về b3 hoặc c2 nếu Đen đi ...Na5.",
  "The Giuoco Pianissimo. d3 keeps e4 safe and the centre closed for now. Typical set-up: O-O, Re1, a4, h3 and the knight tour Nbd2-f1-g3, with d4 only when it gains something.":
    "Giuoco Pianissimo. d3 giữ e4 an toàn và tạm thời đóng trung tâm. Thế trận điển hình: O-O, Re1, a4, h3 và hành trình của Mã Nbd2-f1-g3, chỉ đi d4 khi được lợi.",
  "Re1 defends e4 and frees f1 for the knight: Nbd2-f1-g3 (or e3) is the standard manoeuvre in these slow positions.":
    "Re1 bảo vệ e4 và nhường ô f1 cho Mã: Nbd2-f1-g3 (hoặc e3) là cách điều động tiêu chuẩn trong những thế cờ chậm này.",
  "Black keeps the bishop on the a7-g1 diagonal, out of reach of a later d4 or b4. White carries on with the same plan: Re1 or a4, Nbd2 and h3.":
    "Đen giữ Tượng trên đường chéo a7-g1, ngoài tầm với của d4 hoặc b4 về sau. Trắng tiếp tục kế hoạch cũ: Re1 hoặc a4, Nbd2 và h3.",
  "Black frees the game with an early ...d5. After the exchange on d5 the e5-pawn is Black's weak point: Re1 hits it at once.":
    "Đen giải toả thế cờ bằng ...d5 sớm. Sau khi đổi ở d5, Tốt e5 là điểm yếu của Đen: Re1 đánh vào nó ngay.",
  "Without ...Nf6 in, e4 is not attacked, so White strikes in the centre at once. After ...exd4 cxd4 White has the ideal pawn pair on e4 and d4.":
    "Khi Đen chưa đi ...Nf6, e4 không bị tấn công, nên Trắng đánh vào trung tâm ngay. Sau ...exd4 cxd4, Trắng có cặp Tốt lý tưởng ở e4 và d4.",
  "Against the Two Knights, 4.d3 sidesteps the forcing theory of 4.Ng5 and 4.d4 and leads to the same slow manoeuvring game as the Giuoco Pianissimo.":
    "Gặp Phòng thủ Hai Mã, 4.d3 né lý thuyết ép buộc của 4.Ng5 và 4.d4, dẫn tới lối chơi điều động chậm như Giuoco Pianissimo.",
  "A Ruy Lopez-like structure without the Lopez bishop. White plays a4 for space on the queenside, c3, and the Nbd2-f1-g3 route; the bishop retreats to a2 if Black plays ...Na5.":
    "Cấu trúc giống Ruy Lopez nhưng không có Tượng b5. Trắng đi a4 để lấn không gian bên cánh Hậu, c3, và đưa Mã theo đường Nbd2-f1-g3; Tượng lui về a2 nếu Đen đi ...Na5.",
  "Black keeps the king in the centre to try ...g5 and a kingside pawn storm. White answers in the centre: d4 or b4 open lines before Black's attack gets going.":
    "Đen để Vua ở trung tâm để thử ...g5 và tràn Tốt bên cánh Vua. Trắng đáp lại ở trung tâm: d4 hoặc b4 mở cột trước khi đòn tấn công của Đen kịp triển khai.",
  "An Open Game with White a tempo up: castle first, then Re1 to press e5. The d5-knight can be chased with a later Nbd2-e4 or c4 ideas.":
    "Một Ván Mở mà Trắng hơn một nhịp: nhập thành trước, rồi Re1 để ép e5. Mã d5 có thể bị đuổi về sau bằng Nbd2-e4 hoặc các ý đồ c4.",
  "The King's Indian set-up: Black lets White take the centre with c4, d4 and e4, then attacks it with ...e5 or ...c5 once castled. The g7-bishop is the soul of the defence: keep it.":
    "Thế trận Phòng thủ Ấn Độ cổ Vua: Đen để Trắng chiếm trung tâm bằng c4, d4 và e4, rồi tấn công nó bằng ...e5 hoặc ...c5 sau khi nhập thành. Tượng g7 là linh hồn của thế phòng thủ: hãy giữ nó.",
  "The Classical main line. ...e5 asks White to choose: keep the tension, exchange on e5 (a harmless endgame), or close the centre with d5 and race on opposite wings.":
    "Biến chính Cổ điển. ...e5 buộc Trắng phải chọn: giữ thế căng, đổi ở e5 (một tàn cuộc vô hại), hoặc đóng trung tâm bằng d5 và đua tấn công ở hai cánh ngược nhau.",
  "The Mar del Plata. The centre is locked, so both sides attack where their pawns point: White on the queenside with c5, Black on the kingside with ...Nd7 (or ...Nh5), ...f5, ...f4 and ...g5. Speed matters more than material.":
    "Mar del Plata. Trung tâm đã khoá, nên mỗi bên tấn công về phía Tốt của mình chĩa tới: Trắng bên cánh Hậu bằng c5, Đen bên cánh Vua bằng ...Nd7 (hoặc ...Nh5), ...f5, ...f4 và ...g5. Tốc độ quan trọng hơn chất.",
  "The knight clears the way for ...f5. After ...f4 Black follows with ...g5-g4 and brings the rook and the d7-knight (via f6) to the kingside; the c8-bishop often goes to the attack too.":
    "Mã dọn đường cho ...f5. Sau ...f4, Đen tiếp tục ...g5-g4 và đưa Xe cùng Mã d7 (qua f6) sang cánh Vua; Tượng c8 cũng thường tham gia tấn công.",
  "Against the Bayonet (9.b4) the knight goes to h5 at once: it prepares ...f5 and eyes f4. White's queenside play is fast, so Black must not lose a tempo.":
    "Gặp biến Bayonet (9.b4), Mã lên h5 ngay: nó chuẩn bị ...f5 và nhắm ô f4. Phản công bên cánh Hậu của Trắng rất nhanh, nên Đen không được mất nhịp.",
  "...a5 slows White's b4 and c5. White needs a3, Rb1 and b4 to open the queenside, which gives Black time for ...Nd7 and ...f5.":
    "...a5 làm chậm b4 và c5 của Trắng. Trắng cần a3, Rb1 và b4 để mở cánh Hậu, điều đó cho Đen thời gian đi ...Nd7 và ...f5.",
  "The bishop on e3 is a target: ...Ng4 hits it and prepares ...f5. White usually retreats Bg5 and Black answers ...f6, keeping the knight active.":
    "Tượng ở e3 là mục tiêu: ...Ng4 đánh vào nó và chuẩn bị ...f5. Trắng thường lui Bg5 và Đen đáp ...f6, giữ Mã hoạt động.",
  "Against the Sämisch, the pawn sacrifice ...c5 strikes at d4 before White's kingside attack (Qd2, Bh6, h4-h5) starts. After dxc5 dxc5 Black gets fast development and the d-file.":
    "Gặp Sämisch, nước thí Tốt ...c5 đánh vào d4 trước khi đòn tấn công cánh Vua của Trắng (Qd2, Bh6, h4-h5) bắt đầu. Sau dxc5 dxc5, Đen phát triển nhanh và có cột d.",
  "Against the Averbakh, ...c5 hits d4 at once. If White closes with d5, Black plays ...e6 or ...b5 ideas for queenside play, and ...h6 asks the g5-bishop where it is going.":
    "Gặp Averbakh, ...c5 đánh vào d4 ngay. Nếu Trắng đóng bằng d5, Đen dùng các ý đồ ...e6 hoặc ...b5 để phản công bên cánh Hậu, và ...h6 hỏi Tượng g5 muốn đi đâu.",
  "The Four Pawns Attack builds a huge centre. ...c5 undermines it at once; after d5 and ...e6 Black opens the e-file against the overextended pawns.":
    "Tấn công Bốn Tốt dựng một trung tâm đồ sộ. ...c5 phá nó ngay; sau d5 và ...e6, Đen mở cột e nhắm vào các Tốt đã dàn trải quá mức.",
  "The Makogonov system: h3 keeps ...Ng4 and ...Bg4 away and prepares Be3 and g4. Black answers with the usual ...e5, or ...c5 against Bg5.":
    "Hệ thống Makogonov: h3 ngăn ...Ng4 và ...Bg4, đồng thời chuẩn bị Be3 và g4. Đen đáp bằng ...e5 quen thuộc, hoặc ...c5 khi Trắng đi Bg5.",
  "The Nimzo-Indian. The pin stops e4, and Black is ready to give the bishop for the c3-knight: doubled c-pawns and a fight for the light squares against White's bishop pair.":
    "Phòng thủ Nimzo-Ấn. Thế ghim ngăn e4, và Đen sẵn sàng đổi Tượng lấy Mã c3: Tốt c chồng và cuộc tranh chấp các ô trắng trước cặp Tượng của Trắng.",
  "The Rubinstein main line. Black has developed everything and pressures d4 with three pieces. White must decide about the c4/d5 tension; the classic continuation a3 Bxc3 bxc3 gives White the bishop pair for a weakened pawn front.":
    "Biến chính Rubinstein. Đen đã phát triển đủ quân và ép d4 bằng ba quân. Trắng phải quyết định về thế căng c4/d5; tiếp diễn kinh điển a3 Bxc3 bxc3 cho Trắng cặp Tượng nhưng hàng Tốt phía trước bị suy yếu.",
  "...Qc7 controls e5 and prepares ...dxc4 and ...e5: Black aims to free the centre so that the c3/c4 doubled pawns become a long-term target.":
    "...Qc7 kiểm soát e5 và chuẩn bị ...dxc4 cùng ...e5: Đen muốn giải phóng trung tâm để cặp Tốt chồng c3/c4 thành mục tiêu lâu dài.",
  "Black takes the bishop pair from White and strikes back at once with ...c5, hitting d4 before White can push e4.":
    "Đen lấy đi cặp Tượng của Trắng và phản công ngay bằng ...c5, đánh vào d4 trước khi Trắng kịp đẩy e4.",
  "Against Ne2 White wants to recapture on c3 with the knight and keep a healthy structure, so the bishop retreats. The position is a Queen's Gambit Declined in which White's knight is less active on e2.":
    "Khi gặp Ne2, Trắng muốn ăn lại ở c3 bằng Mã để giữ cấu trúc lành mạnh, nên Tượng lui. Thế cờ là một Gambit Hậu Từ chối trong đó Mã Trắng ở e2 kém hoạt động hơn.",
  "The Classical Variation. White gets the bishop pair without doubled pawns, at the cost of time. Black develops fast with ...b6 and ...Bb7, fights for e4, and keeps the position closed for the knights.":
    "Biến Cổ điển. Trắng có cặp Tượng mà không bị Tốt chồng, nhưng phải trả giá bằng thời gian. Đen phát triển nhanh với ...b6 và ...Bb7, tranh ô e4, và giữ thế cờ đóng để Mã phát huy.",
  "The bishop on b7 controls e4. Black plans ...d6 and ...Nbd7 (a Queen's Indian set-up), or ...h6 and ...d5 to open the game against White's king, which is still in the centre.":
    "Tượng ở b7 kiểm soát e4. Đen dự định ...d6 và ...Nbd7 (thế trận kiểu Phòng thủ Ấn Độ cổ Hậu), hoặc ...h6 và ...d5 để mở ván cờ khi Vua Trắng vẫn ở trung tâm.",
  "If White grabs the centre with e4, Black counters at once with ...d5; after e5 the knight jumps to e4 and ...c5 attacks the overextended centre.":
    "Nếu Trắng chiếm trung tâm bằng e4, Đen phản công ngay bằng ...d5; sau e5, Mã nhảy vào e4 và ...c5 tấn công trung tâm đã dàn trải quá mức.",
  "Against the Three Knights, ...b6 and ...Bb7 aim at e4 and keep the option of ...Bxc3 when White plays a3.":
    "Gặp biến Ba Mã, ...b6 và ...Bb7 nhắm vào e4 và giữ khả năng ...Bxc3 khi Trắng đi a3.",
  "Against the Kmoch (4.f3), which prepares e4, Black stops it with ...d5 and attacks the centre with ...c5 at once.":
    "Gặp Kmoch (4.f3) chuẩn bị e4, Đen chặn bằng ...d5 và tấn công trung tâm bằng ...c5 ngay.",
  "The Sämisch. White has the bishop pair and doubled c-pawns; Black blocks the centre with ...c5, ...d6 and ...e5 or ...Nc6, and targets the c4-pawn with ...b6, ...Ba6 and ...Na5.":
    "Sämisch. Trắng có cặp Tượng và Tốt c chồng; Đen khoá trung tâm bằng ...c5, ...d6 và ...e5 hoặc ...Nc6, rồi nhắm vào Tốt c4 bằng ...b6, ...Ba6 và ...Na5.",
  "Against the Leningrad, Black fixes the doubled pawns on dark squares and builds a blockade with ...d6 and ...e5; the knights will find squares on d7 and f6 or g6.":
    "Gặp biến Leningrad, Đen cố định cặp Tốt chồng trên ô đen và phong toả bằng ...d6 và ...e5; các Mã sẽ tìm được ô ở d7 và f6 hoặc g6.",
  "The Queen's Gambit. c4 attacks d5 from the side: if Black takes, White gets e4 and the centre; if Black holds d5, the c-pawn exerts lasting pressure on it.":
    "Gambit Hậu. c4 tấn công d5 từ bên cạnh: nếu Đen ăn, Trắng có e4 và trung tâm; nếu Đen giữ d5, Tốt c tạo sức ép lâu dài lên nó.",
  "Against the Slav's ...dxc4, a4 stops ...b5, which would hold the pawn. White regains c4 with e3 and Bxc4 and has a small, lasting space edge.":
    "Gặp ...dxc4 của Slav, a4 ngăn ...b5, nước sẽ giữ được Tốt. Trắng lấy lại c4 bằng e3 và Bxc4 và có ưu thế không gian nhỏ nhưng lâu dài.",
  "The Czech Slav main line. Black's light-squared bishop is outside the pawn chain, so White plays for e4 (prepared by O-O, Qe2 or Nh4) to gain space in the centre.":
    "Biến chính Slav Séc. Tượng ô trắng của Đen nằm ngoài chuỗi Tốt, nên Trắng chơi để đẩy e4 (chuẩn bị bằng O-O, Qe2 hoặc Nh4) nhằm lấn không gian ở trung tâm.",
  "Against the Semi-Slav, Bg5 invites the sharpest lines: the Botvinnik (...dxc4 and ...b5) and the Moscow / Anti-Moscow (...h6). White gives a pawn for development and a kingside initiative.":
    "Gặp Semi-Slav, Bg5 mời gọi những biến sắc bén nhất: Botvinnik (...dxc4 và ...b5) và Moscow / Anti-Moscow (...h6). Trắng thí một Tốt để đổi lấy phát triển và thế chủ động bên cánh Vua.",
  "The Anti-Moscow Gambit. After ...dxc4 e4 g5 Bg3 b5, White has given a pawn for a strong centre and pressure on Black's loosened kingside.":
    "Gambit Anti-Moscow. Sau ...dxc4 e4 g5 Bg3 b5, Trắng đã bỏ một Tốt để có trung tâm mạnh và sức ép lên cánh Vua đã bị nới lỏng của Đen.",
  "Against the Chebanenko (...a6), c5 locks the queenside and takes away ...b5 ideas with tempo. White then fights for e4 and plays on the kingside, while Black aims for ...e5.":
    "Gặp Chebanenko (...a6), c5 khoá cánh Hậu và được nhịp khi tước đi các ý đồ ...b5. Sau đó Trắng tranh ô e4 và chơi bên cánh Vua, còn Đen nhắm tới ...e5.",
  "Against the Queen's Gambit Declined White develops with Nc3 and Nf3 and keeps the pin Bg5 or the active Bf4 in reserve.":
    "Gặp Gambit Hậu Từ chối, Trắng phát triển bằng Nc3 và Nf3, giữ thế ghim Bg5 hoặc nước Bf4 hoạt động làm phương án dự trữ.",
  "The 5.Bf4 system. The bishop stays active outside the pawn chain; White often plays c5 to gain space on the queenside if Black plays ...c5 or ...Nbd7 slowly.":
    "Hệ thống 5.Bf4. Tượng vẫn hoạt động ngoài chuỗi Tốt; Trắng thường đi c5 để lấn không gian bên cánh Hậu nếu Đen chậm chạp đi ...c5 hoặc ...Nbd7.",
  "Against the Semi-Slav move order, e3 is the solid choice: after ...Nf6 Nf3 Nbd7 Qc2 White keeps e4 under control and develops calmly.":
    "Gặp thứ tự nước của Semi-Slav, e3 là lựa chọn vững chắc: sau ...Nf6 Nf3 Nbd7 Qc2, Trắng giữ e4 trong tầm kiểm soát và phát triển bình tĩnh.",
  "Against the Tarrasch, White isolates the d-pawn: after ...exd5, Nf3, g3 and Bg2 press on d5, and the endgame favours the side without the isolated pawn.":
    "Gặp Tarrasch, Trắng làm Tốt d cô lập: sau ...exd5, Nf3, g3 và Bg2 ép vào d5, và tàn cuộc có lợi cho bên không có Tốt cô lập.",
  "Against the Queen's Gambit Accepted, White does not rush to recover the pawn: Nf3 stops ...e5, then e3 and Bxc4 win it back with easy development.":
    "Gặp Gambit Hậu Chấp nhận, Trắng không vội lấy lại Tốt: Nf3 ngăn ...e5, rồi e3 và Bxc4 lấy lại Tốt với phát triển dễ dàng.",
  "The Classical QGA. White has the more active pieces; plans include a4 against ...b5, Qe2 and Rd1, and the central break e4 or d4-d5.":
    "Gambit Hậu Chấp nhận Cổ điển. Trắng có các quân hoạt động hơn; kế hoạch gồm a4 chống ...b5, Qe2 và Rd1, cùng đòn đột phá trung tâm e4 hoặc d4-d5.",
  "The Sicilian fights for d4 from the side. After a later ...cxd4 Black has two central pawns against one and the half-open c-file, at the cost of some development.":
    "Sicilian tranh ô d4 từ bên cạnh. Sau ...cxd4, Đen có hai Tốt trung tâm đấu với một và cột c nửa mở, đổi lại phát triển chậm hơn một chút.",
  "...d6 takes e5 away from White's pawn and knight and prepares ...Nf6. Both the Najdorf and the Dragon stay available.":
    "...d6 tước ô e5 của Tốt và Mã Trắng, đồng thời chuẩn bị ...Nf6. Cả Najdorf lẫn biến Rồng vẫn còn để ngỏ.",
  "Trade the c-pawn for White's d-pawn: two central pawns against one, and the c-file for your rooks.":
    "Đổi Tốt c lấy Tốt d của Trắng: hai Tốt trung tâm đấu với một, và cột c cho các Xe của bạn.",
  "Hit e4 at once, so White must defend it with Nc3 and cannot set up the Maroczy Bind with c4.":
    "Đánh vào e4 ngay, để Trắng phải bảo vệ bằng Nc3 và không thể dựng thế Maroczy bằng c4.",
  "Develop with tempo on the early queen. After Bb5 ...Bd7 the bishop pair or a solid ...Nf6, ...e6 set-up follows.":
    "Phát triển và được nhịp nhờ đuổi Hậu ra sớm. Sau Bb5 ...Bd7 là cặp Tượng hoặc thế trận vững chắc ...Nf6, ...e6.",
  "The Najdorf. ...a6 keeps the knights and bishop off b5 and prepares ...e5 or ...e6 and ...b5. Black waits to see White's set-up before choosing.":
    "Najdorf. ...a6 không cho Mã và Tượng vào b5, đồng thời chuẩn bị ...e5 hoặc ...e6 và ...b5. Đen chờ xem thế trận của Trắng rồi mới chọn.",
  "Against the English Attack ...e5 kicks the d4-knight and takes d4 for good. The price is the d5 hole, which the bishop on e6 will guard.":
    "Gặp Tấn công Anh, ...e5 đuổi Mã d4 và chiếm ô d4 lâu dài. Cái giá là ô yếu d5, nơi Tượng e6 sẽ canh giữ.",
  "The bishop controls d5. Next ...Be7 and ...Nbd7, and ...d5 as soon as White lets it: that break frees Black's whole game.":
    "Tượng kiểm soát d5. Tiếp theo là ...Be7 và ...Nbd7, rồi ...d5 ngay khi Trắng cho phép: đòn phá đó giải phóng toàn bộ thế cờ của Đen.",
  "White wants g4-g5. ...h5 stops it before it starts, so the kingside stays closed and Black keeps both castling options.":
    "Trắng muốn đi g4-g5. ...h5 chặn ý đồ đó từ đầu, nên cánh Vua vẫn đóng và Đen giữ được cả hai khả năng nhập thành.",
  "Against Qd2 without f3 ...Nbd7 covers f6 and c5; ...Be7, ...O-O and ...b5 follow, with play on the queenside.":
    "Gặp Qd2 khi chưa có f3, ...Nbd7 bảo vệ f6 và c5; tiếp theo là ...Be7, ...O-O và ...b5, phản công bên cánh Hậu.",
  "Against 6.Bg5 ...e6 keeps d5 covered and lets the bishop come to e7 to break the pin.":
    "Gặp 6.Bg5, ...e6 giữ ô d5 và cho Tượng ra e7 để thoát ghim.",
  "The Poisoned Pawn. The queen hits b2 and the d4-knight; White either gives a pawn or loses time retreating.":
    "Biến Tốt Độc. Hậu tấn công b2 và Mã d4; Trắng hoặc bỏ một Tốt, hoặc mất thời gian lui quân.",
  "Take the pawn: the queen comes back through ...Qa3. White gets development and attacking chances, so learn the lines to the end.":
    "Ăn Tốt: Hậu rút về qua ...Qa3. Trắng có phát triển và cơ hội tấn công, nên hãy học các biến tới cùng.",
  "Against the quiet 6.Be2 the classical plan: ...e5, ...Be7, ...O-O and ...Be6, fighting for d5.":
    "Gặp nước êm 6.Be2, kế hoạch cổ điển: ...e5, ...Be7, ...O-O và ...Be6, tranh ô d5.",
  "Develop and castle before anything else. With the knight on b3 White has no pressure on d6, so Black has time.":
    "Phát triển và nhập thành trước đã. Khi Mã ở b3, Trắng không ép được d6, nên Đen có thời gian.",
  "6.h3 prepares g4. ...e5 hits the centre first; after Nde2 ...h5 stops g4 for good.":
    "6.h3 chuẩn bị g4. ...e5 đánh vào trung tâm trước; sau Nde2, ...h5 chặn hẳn g4.",
  "Against the Sozin bishop ...e6 blocks the a2-g8 diagonal so the bishop hits a pawn, not f7.":
    "Gặp Tượng Sozin, ...e6 chắn đường chéo a2-g8 để Tượng chỉ đánh vào một Tốt chứ không phải f7.",
  "Gain space with tempo: ...b5-b4 hits the c3-knight and ...Bb7 adds pressure on e4.":
    "Lấn không gian và được nhịp: ...b5-b4 đánh vào Mã c3 và ...Bb7 tăng sức ép lên e4.",
  "Against 6.f4 ...e5 hits the knight and the f4-pawn at once; ...Nbd7 and ...Be7 follow.":
    "Gặp 6.f4, ...e5 đánh vào Mã và Tốt f4 cùng lúc; tiếp theo là ...Nbd7 và ...Be7.",
  "The Dragon. The bishop goes to g7 and looks down the long diagonal at b2 and the white king if it castles long.":
    "Biến Rồng. Tượng lên g7 và nhìn dọc đường chéo dài về b2 và về Vua Trắng nếu Trắng nhập thành cánh Hậu.",
  "Castle quickly: the Yugoslav Attack (Qd2, O-O-O, h4-h5) is coming and Black's counterplay needs the king safe first.":
    "Nhập thành nhanh: Tấn công Nam Tư (Qd2, O-O-O, h4-h5) đang tới và phản công của Đen cần Vua an toàn trước.",
  "Develop and hit d4. Then ...Bd7, ...Rc8 and ...Ne5-c4 on the c-file, or ...d5 at once when White castles long.":
    "Phát triển và đánh vào d4. Sau đó ...Bd7, ...Rc8 và ...Ne5-c4 trên cột c, hoặc ...d5 ngay khi Trắng nhập thành cánh Hậu.",
  "The Classical Dragon has no race: ...Nc6 and ...d5 or ...Be6 give Black easy play.":
    "Biến Rồng Cổ điển không có cuộc đua tấn công: ...Nc6 và ...d5 hoặc ...Be6 cho Đen lối chơi dễ dàng.",
  "Against an early Bc4 just develop; ...O-O, ...Nc6 and ...Nxd4 or ...Qb6 tickle the bishop.":
    "Gặp Bc4 sớm, cứ phát triển; ...O-O, ...Nc6 và ...Nxd4 hoặc ...Qb6 quấy rối Tượng.",
  "The Moscow. Block with the bishop: trading light-squared bishops removes a piece Black often struggles to place.":
    "Biến Moscow. Che bằng Tượng: đổi Tượng ô trắng loại bỏ quân mà Đen thường khó tìm chỗ đặt.",
  "Recapture with the queen so the b8-knight can go to c6. Then ...Nf6 and ...g6 or ...e6.":
    "Ăn lại bằng Hậu để Mã b8 ra c6. Sau đó ...Nf6 và ...g6 hoặc ...e6.",
  "Develop the knight before ...Nf6; if White plays c3 and d4, Black takes on e4 or keeps the centre tense.":
    "Phát triển Mã trước ...Nf6; nếu Trắng đi c3 và d4, Đen ăn ở e4 hoặc giữ thế căng ở trung tâm.",
  "Against 2.Nc3 ...d6 keeps every set-up open. Black does not need to know the Open Sicilian theory if White goes for the Closed.":
    "Gặp 2.Nc3, ...d6 để ngỏ mọi thế trận. Đen không cần biết lý thuyết Sicilian Mở nếu Trắng chọn Sicilian Đóng.",
  "Against the Grand Prix the fianchetto: the bishop on g7 eyes the long diagonal and covers the king if White plays f4-f5.":
    "Gặp Grand Prix, chơi fianchetto: Tượng g7 nhìn dọc đường chéo dài và che chắn Vua nếu Trắng đi f4-f5.",
  "Against the Alapin ...Nf6 hits e4 at once, so White cannot build the ideal centre with d4 in peace.":
    "Gặp Alapin, ...Nf6 đánh vào e4 ngay, nên Trắng không thể yên ổn dựng trung tâm lý tưởng bằng d4.",
  "The knight is safe on d5 because the c-pawn that would chase it is on c3. ...d6 or ...cxd4 and ...Nc6 attack e5 next.":
    "Mã an toàn ở d5 vì Tốt c có thể đuổi nó đang ở c3. Tiếp theo ...d6 hoặc ...cxd4 và ...Nc6 tấn công e5.",
  "The knight comes out first so f2-f4 stays possible, and the Petroff and Berlin are off the board.":
    "Mã ra trước để f2-f4 vẫn còn khả năng, và Petroff cùng Berlin bị loại khỏi bàn cờ.",
  "The Vienna Gambit. f4 opens the f-file and, after ...d5 fxe5, the pawn on e5 cramps Black's kingside.":
    "Gambit Vienna. f4 mở cột f và, sau ...d5 fxe5, Tốt e5 bó hẹp cánh Vua của Đen.",
  "Develop and defend e5. The e4-knight looks strong, so Qe2 or d3 comes next to chase it.":
    "Phát triển và bảo vệ e5. Mã e4 trông mạnh, nên tiếp theo là Qe2 hoặc d3 để đuổi nó.",
  "The queen hits the knight. After ...Nxc3 dxc3 the bishops open, the e5-pawn stays and White castles long with an attack.":
    "Hậu đánh vào Mã. Sau ...Nxc3 dxc3, các Tượng được mở đường, Tốt e5 đứng vững và Trắng nhập thành cánh Hậu rồi tấn công.",
  "Gain the centre with tempo on the bishop; after ...Bb4 Bd2 the e4-knight runs short of squares.":
    "Chiếm trung tâm và được nhịp nhờ đánh vào Tượng; sau ...Bb4 Bd2, Mã e4 thiếu ô đi.",
  "The bishop aims at f7. With the knight on c3 White can still choose f4 or a quiet d3 and Nge2.":
    "Tượng nhắm vào f7. Với Mã ở c3, Trắng vẫn có thể chọn f4 hoặc nước êm d3 và Nge2.",
  "Keep e4 safe with a pawn. Plans: Nge2, castling and f4, or Bg5 and Nd5 against the f6-knight.":
    "Giữ e4 an toàn bằng Tốt. Kế hoạch: Nge2, nhập thành và f4, hoặc Bg5 và Nd5 nhắm vào Mã f6.",
  "Let Black take the bishop: after ...Nxc4 dxc4 White has the open d-file, a firm grip on d5 and quick development.":
    "Để Đen ăn Tượng: sau ...Nxc4 dxc4, Trắng có cột d mở, kiểm soát chắc ô d5 và phát triển nhanh.",
  "Ne2 keeps the pawn structure intact if Black takes on c3, and the knight goes on to g3 toward f5.":
    "Ne2 giữ cấu trúc Tốt nguyên vẹn nếu Đen ăn ở c3, và Mã tiếp tục lên g3 hướng tới f5.",
  "The queen hits g7 and the c5-bishop at once: Black must play ...Kf8 or ...g6, both weaken the king.":
    "Hậu đánh vào g7 và Tượng c5 cùng lúc: Đen phải đi ...Kf8 hoặc ...g6, cả hai đều làm suy yếu Vua.",
  "Against 2...Bc5 Nf3 attacks e5; the fork trick Nxe5 and d4 is in the air if Black is careless.":
    "Gặp 2...Bc5, Nf3 tấn công e5; đòn chĩa Nxe5 và d4 luôn rình rập nếu Đen bất cẩn.",
  "Against the passive ...d6 develop the bishop to its best square, then d3 and f4 with a kingside initiative.":
    "Gặp nước thụ động ...d6, phát triển Tượng tới ô tốt nhất, rồi d3 và f4 với thế chủ động bên cánh Vua.",
};
