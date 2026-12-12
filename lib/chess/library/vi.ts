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
  "course_london": {
    description: "Một thế trận dùng được trước gần như mọi cách chơi: d4, Bf4, e3, Nf3, c3 và Bd3. Dễ học, khó phá.",
    summary: "Tượng ô đen ra f4 trước khi e3 nhốt nó lại. Trước 1...d5 và 1...Nf6 bạn đi ngay 2.Bf4; trước các nước đầu khác, Nf3 đi trước rồi Tượng theo sau. Bạn học cách đáp ...c5 và ...Qb6, khi nào đi Ne5 hay h3, và đòn phá e3-e4 hoạt động ra sao.",
  },
  "course_jobava_london": {
    description: "London kiểu tấn công: Nc3 và Bf4 nhắm vào c7 và e5, thường kèm nhập thành cánh Hậu và đẩy Tốt tấn công.",
    summary: "Trước 1...d5 và 1...Nf6, Mã ra c3 trước khi Tượng tới f4, nên Nb5 đánh c7 là đe doạ ngay từ đầu. Sau đó Trắng chọn e3 và lối chơi êm, hoặc f3, Qd2, O-O-O rồi e4 hay g4. Các nước đầu khác được đáp theo cách kiện tướng chơi.",
  },
  "course_ruy_lopez": {
    description: "Khai cuộc Tây Ban Nha: hàng trăm năm được chơi ở đỉnh cao, sức ép bền bỉ lên e5 và trung cuộc phong phú.",
    summary: "Trước 3...a6, bạn giữ Tượng bằng Ba4, nhập thành rồi đi Re1, c3 và d4: Tây Ban Nha Đóng. Trước Berlin 3...Nf6, bạn nhập thành và đáp ...Nxe4 bằng Re1. Các nước thứ ba khác được đáp theo cách kiện tướng chơi. Các biến dừng lại khi kế hoạch trung cuộc đã rõ.",
  },
  "course_scotch": {
    description: "Mở trung tâm ngay nước thứ ba. Hai hệ thống trong một khoá học: Scotch (4.Nxd4) và Gambit Scotch (4.Bc4).",
    summary: "Sau 3...exd4, khoá học dạy cả hai cách ăn lại. Scotch ăn lại bằng Mã và đối phó ...Bc5 và ...Nf6 bằng Be3, c3 hoặc Nxc6 rồi e5. Gambit Scotch phát triển trước và bỏ Tốt, nhắm vào f7 và tấn công nhanh. Mỗi hệ thống là một chương riêng.",
  },
  "course_kings_gambit": {
    description: "Gambit lãng mạn: bỏ Tốt f, mở cột f và dựng trung tâm lớn bằng d4.",
    summary: "Sau 2...exf4, bạn đi 3.Nf3 để chặn ...Qh4+, rồi nhắm tới d4, Bxf4 và nhập thành. Trước ...g5, đòn h4 phá chuỗi Tốt; trước ...d5, ván cờ trở lại thế mở và phát triển nhanh. Các cách từ chối như Falkbeer và 2...Bc5 cũng có trong khoá học. Vua Trắng khá trống trải, nên tốc độ quan trọng hơn con Tốt.",
  },
  "course_danish_gambit": {
    description: "Bỏ một hoặc hai Tốt để đổi lấy phát triển: hai Tượng cùng chĩa vào Vua Đen.",
    summary: "Sau ...dxc3 Bc4 và ...cxb2 Bxb2, hai Tượng Trắng chĩa vào f7 và g7 để đổi lấy hai Tốt. Khoá học chỉ ra các cách phòng thủ tốt nhất của Đen, như ...d5 sớm để trả lại Tốt, để bạn biết gambit này đứng ở đâu. Kiện tướng hiếm khi chơi nó, nên khi hết ván của họ, engine cung cấp các nước đáp tốt nhất của Đen.",
  },
  "course_bishops_opening": {
    description: "Tượng ra trước, giữ f2-f4 làm phương án dự trữ và tránh Petroff. Thường chuyển về Italian hoặc Vienna.",
    summary: "Trước 2...Nf6, bạn giữ e4 bằng d3 rồi tiếp tục Nf3, c3 và O-O như một ván Italian chậm, hoặc Nc3 và f4 như Vienna. Trước 2...Nc6 và 2...Bc5, các kế hoạch vẫn như vậy. Mục tiêu là một thế cờ vững mà bạn hiểu rõ, không phải một biến ép buộc.",
  },
  "course_halloween_gambit": {
    description: "Một Mã đổi hai Tốt trung tâm: d4 và e5 đẩy lùi quân Đen. Không chính xác, nhưng là vũ khí bất ngờ trong cờ nhanh.",
    summary: "Từ khai cuộc Bốn Mã, Trắng bỏ một Mã ở e5 rồi đuổi quân Đen bằng d4 và e5. Về lý thuyết Đen phải tốt hơn, nên khoá học đi theo các cách phòng thủ tốt nhất của engine khi kiện tướng không có ván, và bạn học được những nước lui nào giữ được đợt tấn công của Trắng.",
  },
  "course_open_sicilian": {
    description: "Đối đầu trực diện với Sicilian bằng Nf3 và d4: các biến chính trước Najdorf, Rồng, Taimanov và Sveshnikov.",
    summary: "Bạn đổi Tốt d lấy Tốt c của Đen và phát triển vượt trước. Trước Najdorf bạn chơi Tấn công Anh, trước Rồng là thế trận Nam Tư, và trước các hệ thống ...e6 và ...Nc6 là các biến chính kiện tướng dùng. Các biến dừng lại khi kế hoạch trung cuộc đã rõ.",
  },
  "course_rossolimo": {
    description: "Ghim Mã c6 thay vì mở trung tâm: một hệ thống chống Sicilian mang tính chiến lược, mục tiêu là cặp Tốt c chồng.",
    summary: "Sau 3.Bb5, Trắng nhập thành, thường đổi Tượng lấy Mã và đi d3, c3 hoặc b3 với một ván cờ thế trận dài hơi. Trước ...g6, ...e6 và ...d6 kế hoạch hơi khác nhau, mỗi cách là một chương riêng.",
  },
  "course_alapin": {
    description: "Chuẩn bị d4 bằng c3 để ăn lại bằng Tốt và giữ trọn trung tâm. Ít lý thuyết, kế hoạch rõ ràng.",
    summary: "Đen phải đánh vào trung tâm ngay bằng 2...d5 hoặc 2...Nf6. Sau 2...d5 exd5 Qxd5 d4, Hậu Đen bị lộ và Trắng thường có Tốt cô lập với quân hoạt động. Sau 2...Nf6 e5 Nd5 d4, Trắng có không gian. Các cách đáp khác được đối phó theo cách kiện tướng làm.",
  },
  "course_grand_prix": {
    description: "Nc3 và f4 trước Sicilian: phát triển nhanh, nhập thành rồi dồn Tốt cánh Vua và Hậu vào Vua Đen.",
    summary: "Sau 2.Nc3 và 3.f4, Trắng đi Nf3, Bc4 hoặc Bb5, O-O rồi Qe1-h4 hoặc f4-f5. Kế hoạch tốt nhất của Đen là ...g6 kèm ...Bg7, hoặc ...e6 kèm ...d5, và khoá học dạy cả hai. Các nước thứ hai khác được đối phó theo cách kiện tướng làm.",
  },
  "course_smith_morra": {
    description: "Bỏ Tốt d để đổi lấy các đường mở và phát triển vượt trước. Vũ khí thực dụng trước Sicilian.",
    summary: "Sau 3...dxc3 Nxc3, Trắng phát triển bằng Nf3, Bc4, O-O, Qe2 và Rd1, và Tốt d cùng Hậu Đen chịu sức ép trên các cột mở. Nếu Đen từ chối bằng ...Nf6 hoặc ...d5, ván cờ thành Alapin với trung tâm của Trắng còn nguyên.",
  },
  "course_vs_caro_kann": {
    description: "Biến Tiến Tốt: lấn không gian bằng e5 và chơi nhắm vào Tượng ô trắng của Đen.",
    summary: "Sau 2.d4 d5 3.e5, Đen chọn giữa ...Bf5 và ...c5 sớm. Trước ...Bf5 bạn chơi hệ thống Short với Nf3, Be2, O-O và c3; trước ...c5 bạn ăn ở c5 và giữ Tốt chừng nào còn an toàn. Các nước thứ hai khác ngoài ...d5 được đối phó theo cách kiện tướng làm.",
  },
  "course_caro_kann_gambits": {
    description: "Thí Mã trước Caro-Kann: Ng5 rồi ném quân vào f7. Vũ khí bất ngờ cho cờ nhanh.",
    summary: "Sau 4.Nxe4, Mã nhảy tới g5 trước cả ba nước chính. Trước 4...Nf6, Gambit Alien thí quân ở f7; trước 4...Bf5, Mã nhắm vào e6 và f7 nên Đen phải phòng thủ chính xác; trước 4...Nd7, Ng5 là một biến chính được đánh giá cao. Đòn thí về lý thuyết là đáng ngờ: kiện tướng gần như không chơi, nên nước đáp của Đen lấy từ engine, và bạn thấy cả cách phòng thủ tốt nhất lẫn các bẫy.",
  },
  "course_vs_french": {
    description: "Biến Tiến Tốt: không gian bên cánh Vua, trung tâm khoá chặt và Tượng ô trắng của Đen bị nhốt.",
    summary: "Sau 2.d4 d5 3.e5, Đen tấn công chuỗi Tốt bằng ...c5, ...Nc6, ...Qb6 và ...Nge7-f5. Bạn giữ d4 bằng c3 và Nf3, rồi chọn giữa các biến vững với Be2 và a3-b4, hoặc thế trận Bd3 chủ động. Các nước thứ hai khác được đối phó theo cách kiện tướng làm.",
  },
  "course_vs_scandi_alekhine_pirc": {
    description: "Một khoá học cho các nước đáp ít gặp hơn trước 1.e4: 1...d5, 1...Nf6, 1...d6 và 1...g6.",
    summary: "Trước Scandinavian, bạn ăn ở d5 và phát triển kèm nhịp đuổi Hậu. Trước Alekhine, bạn nhận không gian bằng e5, d4 và Nf3. Trước Pirc và Modern, bạn chơi Tấn công 150 với Be3, Qd2 và h4. 1...e5, 1...c5, 1...e6 và 1...c6 nằm ở các khoá học riêng.",
  },
  "course_reti": {
    description: "1.Nf3 và c4: đánh vào trung tâm từ bên cánh và giữ mọi cấu trúc Tốt để ngỏ cho tới khi Đen quyết định.",
    summary: "Trước 1...d5, bạn đi 2.c4 rồi g3 và Bg2, ép lên d5 và đường chéo dài. Trước 1...Nf6, bạn chọn thế trận Tấn công Đông Ấn hoặc kiểu Catalan với g3. Các biến theo thực tiễn của kiện tướng và dừng lại khi cấu trúc đã cố định.",
  },
  "course_nimzo_larsen": {
    description: "1.b3 và Bb2: kiểm soát e5 từ đường chéo dài và chọn trung tâm sau.",
    summary: "Tượng ra b2 ngay. Trước 1...e5, nó đánh vào Tốt e5 và Trắng thêm e3, Bb5 và Nf3. Trước 1...d5 và 1...Nf6, Trắng đi e3, Nf3 và c4: một ván Đông Ấn Hậu đảo màu, hơn một nhịp.",
  },
  "course_bird": {
    description: "1.f4 chiếm e5: Phòng thủ Hà Lan đảo màu, hơn một nhịp cho đợt tấn công cánh Vua.",
    summary: "Trắng dựng Nf3 kèm g3 và Bg2 (kiểu Leningrad) hoặc e3, b3 và Bb2. Trước Gambit From 1...e5, bạn ăn Tốt và nắm các mẹo ...Qh4+ và ...g5. Các nước đầu khác được đối phó theo cách kiện tướng làm.",
  },
  "course_trompowsky": {
    description: "Đánh vào Mã f6 ngay nước thứ hai, kéo Đen ra khỏi các cấu trúc Ấn Độ quen thuộc.",
    summary: "Trước 2...Ne4, Tượng lui về f4 và f3 đuổi Mã. Trước 2...e6, bạn chiếm trung tâm bằng e4. Trước 2...c5 và 2...d5, khoá học theo các biến chính của kiện tướng, thường kèm Bxf6 để phá cấu trúc Tốt của Đen.",
  },
  "course_blackmar_diemer": {
    description: "Bỏ Tốt e, rồi Tốt f: mở cột f và tấn công trước khi Đen phát triển xong.",
    summary: "Sau 2...dxe4 Nc3 Nf6 f3, Trắng hiến thêm một Tốt; sau ...exf3 Nxf3, Trắng có cột f, Bd3, O-O và Ne5. Nếu Đen từ chối bằng ...e6 hoặc ...c6, ván cờ thành Phòng thủ Pháp hoặc Caro-Kann. Khi hết ván của kiện tướng, engine cung cấp các cách phòng thủ tốt nhất của Đen.",
  },
  "course_vs_kid_grunfeld": {
    description: "Chiếm trọn trung tâm: biến Cổ điển trước Đông Ấn Vua và biến Đổi quân trước Grünfeld.",
    summary: "Sau 3.Nc3, Đen chọn: 3...Bg7 và ...d6 (Đông Ấn Vua) hoặc 3...d5 (Grünfeld). Trước Đông Ấn Vua, bạn đi e4, Nf3, Be2 và O-O rồi tranh đấu bên cánh Hậu. Trước Grünfeld, bạn ăn ở d5, đi e4 và giữ trung tâm lớn an toàn trước ...c5 và ...Bg7.",
  },
  "course_e4_e5_black": {
    description: "Một cách đáp cổ điển trọn vẹn trước 1.e4: Tây Ban Nha Đóng, Giuoco Piano, và cách đối phó Scotch, Vienna cùng các gambit.",
    summary: "Trước 2.Nf3 bạn đi 2...Nc6. Trước Tây Ban Nha bạn chọn 3...a6 và Tây Ban Nha Đóng; trước Italian là 3...Bc5; trước Scotch bạn ăn Tốt rồi đánh e4 bằng ...Nf6. Vienna, Gambit Vua và các nước thứ hai khác được đối phó theo cách kiện tướng làm.",
  },
  "course_two_knights": {
    description: "Phản công e4 thay vì đi đối xứng Tượng của Trắng. Lối chơi mở, sắc bén, Đen phải nắm các biến Ng5.",
    summary: "Trước 4.Ng5, bạn chặn bằng ...d5 và sau exd5 đi ...Na5, bỏ một Tốt để lấy nhịp và các đường mở. Trước 4.d4, bạn ăn Tốt và đáp e5 bằng ...d5. Trước nước êm 4.d3, bạn chuyển sang Giuoco Pianissimo với ...Bc5. Mỗi biến là một chương riêng.",
  },
  "course_petrov": {
    description: "Phản công e4 thay vì bảo vệ e5: vững chắc, đối xứng và khó bị đánh bại.",
    summary: "Trước 3.Nxe5, bạn đi ...d6 trước, rồi ăn ở e4 và phát triển ...d5, ...Bd6 và ...O-O. Trước 3.d4, bạn ăn ở e4 và giữ Mã bằng ...d5. Các nước thứ ba khác được đối phó theo cách kiện tướng làm.",
  },
  "course_philidor": {
    description: "Bảo vệ e5 bằng Tốt và dựng thế trận Hanham: vững chắc, gọn gàng và khó bị phá.",
    summary: "Sau 3.d4, bạn đi ...Nf6 trước, để sau Nc3 thì ...Nbd7 giữ e5 mà không phải đổi Hậu. Rồi ...Be7, ...O-O, ...c6 và ...Qc7 hoàn tất thế trận Hanham. Đen hơi chật nhưng vững; khoá học chỉ ra các bẫy Trắng giăng ở f7.",
  },
  "course_stafford_gambit": {
    description: "Bỏ một Tốt để lấy phát triển và bẫy trước nước Nxe5 trong Petrov. Không chính xác, nhưng nguy hiểm trong cờ nhanh.",
    summary: "Sau 4.Nxc6 dxc6, Hậu và hai Tượng Đen ra rất nhanh với ...Bc5 và ...Ng4 nhắm vào f2. Kiện tướng gần như không cho phép biến này, nên nước đáp của Trắng lấy từ engine: bạn học được các bẫy và cả các cách phòng thủ an toàn nhất, khiến Đen bị kém hơn.",
  },
  "course_elephant_gambit": {
    description: "Đánh vào e4 ngay nước thứ hai: lối chơi mở và nhanh, đổi lại thế cờ hơi kém.",
    summary: "Sau 3.exd5, Đen chọn ...e4 để lấn không gian kèm nhịp, hoặc ...Bd6 để giữ e5 và phát triển. Khi hết ván của kiện tướng, nước đáp của Trắng lấy từ engine, nên bạn cũng thấy cách tốt nhất để đối phó gambit này.",
  },
  "course_accelerated_dragon": {
    description: "Tượng Rồng mà chưa cần ...d6: đi ...g6 sớm để ...d5 có thể đi một bước. Gồm cả thứ tự nước Hyper-Accelerated.",
    summary: "Sau 2.Nf3, khoá học dạy cả 2...Nc6 kèm ...g6 (Accelerated) và 2...g6 ngay (Hyper-Accelerated), mỗi cách là một hệ thống riêng. Trước Maróczy Bind, bạn đi ...Bg7, ...Nf6, ...d6 và ...O-O rồi nới lỏng thế kẹp sau. Trước Rossolimo và các hệ thống chống Sicilian khác, bạn vẫn giữ fianchetto.",
  },
  "course_dragon": {
    description: "...g6 và ...Bg7 hướng Tượng xuống đường chéo dài: ván cờ sắc bén, hai bên tấn công ở hai cánh.",
    summary: "Tượng g7 và cột c nửa mở là vũ khí của Đen. Trước Tấn công Nam Tư (Be3, f3, Qd2, O-O-O), bạn nhập thành và chạy đua bằng ...Rc8, ...Ne5-c4 và thí đổi Xe ở c3. Trước các thế êm hơn với Be2 hoặc Bc4, bạn phát triển bình thường và đi ...d5 khi an toàn.",
  },
  "course_najdorf": {
    description: "5...a6 giữ mọi lựa chọn: ...e5 hoặc ...e6, ...b5 và chơi trên cột c.",
    summary: "Nước êm ...a6 ngăn Nb5 và Bb5, chuẩn bị ...b5 hoặc ...e5. Bạn học các cách đáp chính: 6.Be3 (Tấn công Anh), 6.Bg5, 6.Be2 và 6.Bc4, với ...e5 hay ...e6 chọn theo cách kiện tướng chơi, cùng các kế hoạch điển hình: ...b5-b4, ...Nbd7-c5 và thí đổi ở c3.",
  },
  "course_taimanov": {
    description: "...e6 và ...Nc6, giữ Tốt d lại phía sau: quân cờ linh hoạt và ít biến ép buộc.",
    summary: "Trước 5.Nc3, bạn đi ...Qc7 rồi ...a6, ...Nf6 và ...Bb4 hoặc ...b5. Trước 5.Nb5, bạn chặn Nd6+ bằng ...d6 và dựng thế trận kiểu Nhím. Trước Tấn công Anh, bạn phản công bên cánh Hậu.",
  },
  "course_scandinavian": {
    description: "Đánh vào e4 ngay và ăn lại bằng Hậu: cấu trúc rõ ràng, dễ chơi, ít lý thuyết.",
    summary: "Sau 2.exd5 Qxd5 3.Nc3, Hậu ra a5, ghim Mã. Rồi ...Nf6, ...c6 và ...Bf5 hoặc ...Bg4 tạo thế cờ giống Caro-Kann với Hậu đã ra ngoài. Các nước thứ hai khác được đối phó theo cách kiện tướng làm.",
  },
  "course_alekhine": {
    description: "Mời Tốt Trắng tiến lên rồi tấn công chúng: một cách phòng thủ khiêu khích với mục tiêu rõ ràng.",
    summary: "Sau 2.e5 Nd5 3.d4, bạn đánh e5 ngay bằng ...d6. Trước biến Hiện đại 4.Nf3, bạn ghim bằng ...Bg4; trước Bốn Tốt và biến Đổi quân, khoá học chỉ cách tấn công trung tâm lớn. Các nước thứ hai khác được đối phó theo cách kiện tướng làm.",
  },
  "course_pirc": {
    description: "Để Trắng dựng trung tâm rồi đánh vào nó từ hai cánh bằng ...Bg7, ...c5 hoặc ...e5.",
    summary: "Trước Tấn công Áo 4.f4, bạn nhập thành rồi đánh bằng ...c5. Trước Tấn công 150 (Be3, Qd2), bạn thường đi ...c6 và ...b5 trước khi nhập thành. Trước các biến êm với Nf3 và Be2, bạn nhập thành rồi đi ...c6 hoặc ...e5.",
  },
  "course_modern": {
    description: "Tượng lên g7 trước khi Mã nào ra: cách đáp linh hoạt nhất trước 1.e4.",
    summary: "Sau 2.d4 Bg7 3.Nc3 d6, Đen giữ mọi cấu trúc để ngỏ: ...a6 và ...b5, ...c6 và ...d5, hoặc ...e5. Trắng có thể chiếm trung tâm lớn; kế hoạch của bạn là phá nó. Các nước thứ hai khác được đối phó theo cách kiện tướng làm.",
  },
  "course_french": {
    description: "...e6 và ...d5: trung tâm vững như đá và phản công vào chuỗi Tốt của Trắng.",
    summary: "Trước biến Tiến Tốt, bạn đánh vào chuỗi Tốt bằng ...c5, ...Nc6 và ...Qb6. Trước 3.Nc3, bạn chơi biến Cổ điển ...Nf6, và trước Tarrasch 3.Nd2, bạn đánh ...c5 ngay. Biến Đổi quân để lại thế cờ đối xứng, mở, nơi Tượng ô trắng của bạn được tự do.",
  },
  "course_nimzowitsch_defence": {
    description: "1...Nc6 đánh vào d4 và e5, giữ cho Đen nhiều lựa chọn: ...d5, ...e5 hoặc ...d6.",
    summary: "Trước 2.d4, bạn đi ...d5; sau e5, Tượng ra f5 rồi ...e6 và ...f6 đánh vào chuỗi Tốt, như Phòng thủ Pháp nhưng Tượng ô trắng ở ngoài. Trước 2.Nf3, bạn chọn ...d6 và thế trận kiểu Pirc. Các nước thứ hai khác được đối phó theo cách kiện tướng làm.",
  },
  "course_qgd": {
    description: "Giữ d5 bằng ...e6: cách đáp vững chắc nhất trước 1.d4, được các nhà vô địch thế giới chơi suốt một thế kỷ.",
    summary: "Bạn phát triển ...Nf6, ...Be7 và ...O-O rồi giải phóng thế cờ bằng ...c5 hoặc ...e5. Trước Bg5, bạn gỡ ghim bình tĩnh; trước biến Đổi quân, bạn nắm cấu trúc Carlsbad và tấn công thiểu số của Trắng. Các biến theo thực tiễn của kiện tướng.",
  },
  "course_slav": {
    description: "Bảo vệ d5 bằng Tốt c và giữ Tượng c8 tự do: vững như Gambit Hậu Từ chối nhưng không có con Tượng khó chịu.",
    summary: "Ở biến chính, bạn ăn ở c4 và đưa Tượng ra f5 sau a4. Trước nước êm e3, Tượng ra ngoài trước ...e6. Trước Slav Đổi quân, bạn phát triển đối xứng một cách cẩn thận. Các biến theo thực tiễn của kiện tướng.",
  },
  "course_semi_slav": {
    description: "...c6 và ...e6 tạo trung tâm không thể phá, sẵn sàng ...dxc4 và ...b5 để giành không gian cánh Hậu.",
    summary: "Trước 5.e3, bạn đi ...Nbd7 và Meran ...dxc4 rồi ...b5. Trước 5.Bg5, bạn chọn biến Moscow ...h6. Các nước thứ năm khác được đối phó theo cách kiện tướng làm.",
  },
  "course_qga": {
    description: "Ăn Tốt mà không cố giữ nó: phát triển thoải mái và đánh nhanh vào d4.",
    summary: "Trước 3.Nf3 và 3.e3, bạn đi ...Nf6, ...e6 và ...c5, biến chính cổ điển. Trước 3.e4, bạn đánh ...e5 ngay. Trắng lấy lại Tốt; đổi lại bạn phát triển dễ dàng và có kế hoạch rõ ràng.",
  },
  "course_qid": {
    description: "Kiểm soát e4 từ b7 thay vì tranh d5 bằng Tốt: cách đáp vững và linh hoạt trước 3.Nf3.",
    summary: "Trước 4.g3, bạn đánh c4 bằng ...Ba6. Trước Petrosian 4.a3, Tượng ra b7 và tiếp theo là ...d5. Trước 4.Nc3, bạn ghim bằng ...Bb4 theo kiểu Nimzo. Các biến theo thực tiễn của kiện tướng.",
  },
  "course_grunfeld": {
    description: "Để Trắng có trung tâm lớn, rồi tấn công nó bằng quân và đòn phá ...c5. Năng động và sắc bén.",
    summary: "Trước biến Đổi quân, bạn đổi ở c3 rồi đánh d4 bằng ...Bg7, ...c5, ...Nc6 và ...Qa5. Trước Bf4 và các biến êm với Nf3, bạn nhập thành rồi phản công bằng ...c5 hoặc ...dxc4. Tượng g7 là quân then chốt trong mọi biến.",
  },
  "course_budapest": {
    description: "Bỏ một Tốt để chống 1.d4 bằng các đường mở; Đen thường lấy lại nó bằng ...Ng4 và ...Nc6.",
    summary: "Sau 3.dxe5 Ng4, bạn dồn quân vào e5 bằng ...Nc6, ...Bb4+ và ...Qe7. Trước 4.Bf4 và 4.Nf3, con Tốt thường bị mất; trước 4.e4, bạn ăn bằng Mã và giữ nó vững ở e5.",
  },
  "course_dutch": {
    description: "Tranh ô e4 bằng Tốt f: không gian cánh Vua và cơ hội tấn công. Thế trận Leningrad giữ Vua an toàn.",
    summary: "Trước 2.c4 và g3, bạn chơi Leningrad: ...Nf6, ...g6, ...Bg7, ...O-O và ...d6, rồi ...Qe8 và ...e5. Trước Gambit Staunton 2.e4, bạn ăn Tốt. Các nước thứ hai khác được đối phó theo cách kiện tướng làm.",
  },
  "course_englund_gambit": {
    description: "Một đòn hiến Tốt đầy bẫy trước 1.d4. Về lý thuyết là kém, nhưng nguy hiểm với người không chuẩn bị.",
    summary: "Sau 2.dxe5 Nc6 3.Nf3 Qe7, Đen giăng bẫy ...Qb4+ trước Bf4. Các cách phòng thủ đúng của Trắng lấy từ engine khi kiện tướng không có ván, nên bạn học được cả các bẫy lẫn mức rủi ro của Đen.",
  },
  "course_vs_english_reti": {
    description: "Một cách đáp cho các khai cuộc cánh: ...e5 trước 1.c4 và ...d5 trước 1.Nf3.",
    summary: "Trước English, bạn đi 1...e5, một ván Sicilian đảo màu, rồi phát triển ...Nf6, ...Nc6 và ...Bb4 hoặc ...d5. Trước Réti, bạn chiếm trung tâm bằng 1...d5 và chọn thế cờ vững kiểu Gambit Hậu. 1.e4, 1.d4 và các nước đầu khác nằm ở các khoá học riêng.",
  },
};

/** Idea comments, English text to Vietnamese. */
export const IDEA_VI: Record<string, string> = {
  "The Dragon: the bishop goes to g7, where it presses on d4, c3 and b2 for the rest of the game.":
    "Rồng: Tượng lên g7 và từ đó ép d4, c3 và b2 suốt cả ván.",
  "Against the Yugoslav Attack White castles long and pushes h4-h5. Black races on the queenside with ...Nc6, ...Bd7, ...Rc8 and ...Ne5.":
    "Trước Tấn công Nam Tư, Trắng nhập thành dài và đẩy h4-h5. Đen chạy đua ở cánh Hậu bằng ...Nc6, ...Bd7, ...Rc8 và ...Ne5.",
  "The Najdorf: ...a6 takes b5 from White's pieces and prepares ...e5 or ...e6 and ...b5, deciding the centre only after White commits.":
    "Najdorf: ...a6 lấy ô b5 khỏi quân Trắng, chuẩn bị ...e5 hoặc ...e6 và ...b5, chỉ quyết định trung tâm sau khi Trắng đã cam kết.",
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
  "The London. The bishop comes out before e3 closes it in; e3, Nf3, c3, Bd3 and Nbd2 follow in almost any order.":
    "Hệ thống London. Tượng ra ngoài trước khi e3 nhốt nó lại; tiếp theo là e3, Nf3, c3, Bd3 và Nbd2 theo gần như bất kỳ thứ tự nào.",
  "Against 1...Nf6 the same bishop move. Black's most testing answers are ...c5 and ...d5 with ...Qb6 hitting b2.":
    "Trước 1...Nf6 vẫn là nước Tượng đó. Các cách đáp khó nhất của Đen là ...c5 và ...d5 kèm ...Qb6 đánh vào b2.",
  "Hold d4 with e3 and c3. If ...Qb6, Nc3 or Qc1 keeps b2 safe; if ...cxd4, exd4 opens the e-file for the bishop on d3.":
    "Giữ d4 bằng e3 và c3. Nếu ...Qb6, Nc3 hoặc Qc1 giữ an toàn cho b2; nếu ...cxd4, exd4 mở cột e cho Tượng d3.",
  "The pyramid d4-e3-c3 is White's base. Plans: Ne5 backed by f4, or the e3-e4 break once the pieces are out.":
    "Kim tự tháp Tốt d4-e3-c3 là nền móng của Trắng. Kế hoạch: Ne5 được f4 hỗ trợ, hoặc đòn phá e3-e4 khi quân đã ra hết.",
  "Nf3 first keeps the French-style move orders out; the bishop still goes to f4 next.":
    "Đi Nf3 trước để tránh các thứ tự nước kiểu Phòng thủ Pháp; nước sau Tượng vẫn ra f4.",
  "The Jobava London. The knight blocks the c-pawn, but it eyes b5 and e4 and supports a quick e2-e4.":
    "Jobava London. Mã chặn Tốt c, nhưng nó nhắm tới b5 và e4 và hỗ trợ đẩy nhanh e2-e4.",
  "Nb5 hitting c7 is the first threat; Black usually answers ...a6, ...e6 with ...Bd6, or ...c5. White follows with e3, or f3, Qd2 and O-O-O.":
    "Nb5 đánh c7 là đe doạ đầu tiên; Đen thường đáp ...a6, ...e6 kèm ...Bd6, hoặc ...c5. Trắng tiếp tục bằng e3, hoặc f3, Qd2 và O-O-O.",
  "Against 1...Nf6 the same knight move. After ...d5 the bishop goes to f4; after ...g6 or ...e6, e4 builds a classical centre.":
    "Trước 1...Nf6 vẫn là nước Mã đó. Sau ...d5, Tượng ra f4; sau ...g6 hoặc ...e6, e4 dựng trung tâm cổ điển.",
  "The bishop hits the knight that defends e5. Bxc6 and Nxe5 is not a threat yet, because ...Qd4 wins the pawn back, but the pressure grows once White castles and plays d4.":
    "Tượng đánh vào con Mã đang bảo vệ e5. Bxc6 rồi Nxe5 chưa phải là đe doạ, vì ...Qd4 lấy lại Tốt, nhưng sức ép tăng dần khi Trắng nhập thành và đi d4.",
  "Keep the bishop. It goes to b3 and later c2, still aiming at Black's kingside.":
    "Giữ Tượng. Nó lui về b3 rồi c2, vẫn nhắm vào cánh Vua của Đen.",
  "Castle first: e4 is not really hanging, since ...Nxe4 runs into Re1 and d4 (the Open Spanish).":
    "Nhập thành trước: e4 không thực sự bị treo, vì ...Nxe4 gặp Re1 và d4 (Tây Ban Nha Mở).",
  "Protect e4, so Bxc6 and Nxe5 becomes a real threat. After ...b5 Bb3 and c3 prepare d4: the Closed Spanish plan.":
    "Bảo vệ e4, để Bxc6 rồi Nxe5 trở thành đe doạ thật. Sau ...b5, Bb3 và c3 chuẩn bị d4: kế hoạch của Tây Ban Nha Đóng.",
  "Against the Berlin, castle and meet ...Nxe4 with Re1. This keeps queens on and avoids the Berlin endgame.":
    "Trước Berlin, nhập thành và đáp ...Nxe4 bằng Re1. Cách này giữ Hậu trên bàn và tránh tàn cuộc Berlin.",
  "The Scotch opens the centre at once. After ...exd4 there is no slow manoeuvring: White's pieces get free squares straight away.":
    "Scotch mở trung tâm ngay lập tức. Sau ...exd4 không còn điều động chậm rãi: quân Trắng có ngay các ô tự do.",
  "Scotch Game. White keeps a pawn on e4 against none in the centre. Black hits back with ...Bc5 or ...Nf6.":
    "Scotch. Trắng giữ một Tốt ở e4 trong khi Đen không còn Tốt trung tâm. Đen phản công bằng ...Bc5 hoặc ...Nf6.",
  "The Mieses line: after ...bxc6 e5 chases the knight and White gains space; Black's queen often goes to e7 to pin the e-pawn.":
    "Biến Mieses: sau ...bxc6, e5 đuổi Mã và Trắng lấn không gian; Hậu Đen thường lên e7 để ghim Tốt e.",
  "Support the knight. After ...Qf6, c3 holds d4 and Nc2 or Bc4 follows.":
    "Hỗ trợ con Mã. Sau ...Qf6, c3 giữ d4 rồi tiếp theo là Nc2 hoặc Bc4.",
  "Scotch Gambit. Development before material: after ...Nf6, e5 or O-O gives open play; after ...Bc5, c3 offers another pawn.":
    "Gambit Scotch. Phát triển trước, vật chất sau: sau ...Nf6, e5 hoặc O-O dẫn tới lối chơi mở; sau ...Bc5, c3 hiến thêm một Tốt.",
  "Offer the f-pawn to open the f-file and take the centre with d4. White's king is airy, so quick development matters more than the pawn.":
    "Hiến Tốt f để mở cột f và chiếm trung tâm bằng d4. Vua Trắng khá trống, nên phát triển nhanh quan trọng hơn con Tốt.",
  "Stop ...Qh4+. White wants d4, Bxf4 and castling, winning the pawn back with a strong centre.":
    "Chặn ...Qh4+. Trắng muốn đi d4, Bxf4 và nhập thành, lấy lại Tốt với trung tâm mạnh.",
  "Hit the pawn chain before ...g4 gains time. After ...g4 Ne5 the knight is strong and Black's kingside pawns are loose.":
    "Đánh vào chuỗi Tốt trước khi ...g4 giành nhịp. Sau ...g4 Ne5, Mã rất mạnh và các Tốt cánh Vua của Đen bị lỏng.",
  "The classical counter: Black returns the pawn to free the game. After exd5 Nf6 the play is open and White's lead in the centre counts.":
    "Phản đòn cổ điển: Đen trả lại Tốt để giải phóng thế cờ. Sau exd5 Nf6, thế cờ mở và lợi thế trung tâm của Trắng có giá trị.",
  "King's Gambit Declined: the bishop stops short castling. Nf3 and c3 prepare d4 to block its diagonal.":
    "Gambit Vua Từ chối: Tượng ngăn nhập thành cánh ngắn. Nf3 và c3 chuẩn bị d4 để chặn đường chéo của nó.",
  "The Danish offers pawns for time. If Black takes twice, Bc4 and Bxb2 aim both bishops at f7 and g7.":
    "Danish hiến Tốt để lấy nhịp. Nếu Đen ăn hai lần, Bc4 và Bxb2 chĩa cả hai Tượng vào f7 và g7.",
  "Develop first. After ...cxb2 Bxb2 White has two pawns less but huge activity; Black must return material with ...d5 at the right moment.":
    "Phát triển trước. Sau ...cxb2 Bxb2, Trắng kém hai Tốt nhưng quân rất hoạt động; Đen phải trả lại vật chất bằng ...d5 đúng lúc.",
  "The best defence gives the pawn back at once. exd5 keeps the game open; White should expect equality, not an attack.":
    "Cách phòng thủ tốt nhất là trả Tốt ngay. exd5 giữ thế cờ mở; Trắng nên chờ đợi thế cân bằng, không phải một đợt tấn công.",
  "The bishop goes out before the knight, keeping f2-f4 possible and the Petroff off the board.":
    "Tượng ra trước Mã, giữ khả năng đi f2-f4 và tránh Phòng thủ Petroff.",
  "Hold e4 with a pawn. Nf3, c3 and O-O give a slow Italian; Nc3 and f4 give a Vienna-style attack.":
    "Giữ e4 bằng Tốt. Nf3, c3 và O-O cho một ván Italian chậm; Nc3 và f4 cho lối tấn công kiểu Vienna.",
  "The Halloween Gambit: a knight for a pawn now and a second pawn soon. d4 and e5 will chase both black knights.":
    "Gambit Halloween: một Mã đổi một Tốt ngay và thêm một Tốt sau đó. d4 và e5 sẽ đuổi cả hai Mã Đen.",
  "The second pawn with tempo. e5 next drives the f6-knight back; White's compensation is space and a lead in development.":
    "Tốt thứ hai đi kèm nhịp. Nước sau e5 đẩy Mã f6 lùi lại; bù lại cho Trắng là không gian và phát triển vượt trước.",
  "Prepare d4. White trades the d-pawn for Black's c-pawn and gets open lines and a lead in development; Black gets an extra central pawn.":
    "Chuẩn bị d4. Trắng đổi Tốt d lấy Tốt c của Đen, có các đường mở và phát triển vượt trước; Đen có thêm một Tốt trung tâm.",
  "English Attack against the Najdorf: f3, Qd2, O-O-O and g4-g5. White attacks on the kingside while Black counterattacks on the queenside.":
    "Tấn công Anh trước Najdorf: f3, Qd2, O-O-O và g4-g5. Trắng tấn công cánh Vua trong khi Đen phản công cánh Hậu.",
  "Against the Dragon, the Yugoslav set-up: f3, Qd2, Bh6 to trade the dragon bishop, and h4-h5 to open the h-file.":
    "Trước biến Rồng là thế trận Nam Tư: f3, Qd2, Bh6 để đổi Tượng Rồng, và h4-h5 để mở cột h.",
  "The knight sits on d4. Against ...Nf6, Nc3 brings the Sveshnikov ...e5; against ...e6 or ...g6, Nc3 and Be3 keep things flexible.":
    "Mã đứng ở d4. Trước ...Nf6, Nc3 dẫn tới Sveshnikov ...e5; trước ...e6 hoặc ...g6, Nc3 và Be3 giữ thế linh hoạt.",
  "Against ...e6 systems (Taimanov, Kan, Four Knights) White develops with Nc3 and Be2 or Bd3 and aims at the weak d6-square.":
    "Trước các hệ thống ...e6 (Taimanov, Kan, Bốn Mã), Trắng phát triển bằng Nc3 và Be2 hoặc Bd3 và nhắm vào ô yếu d6.",
  "The Rossolimo pins the knight before d4 is needed. White often gives the bishop for the knight to double Black's c-pawns.":
    "Rossolimo ghim Mã trước khi cần đi d4. Trắng thường đổi Tượng lấy Mã để Đen có cặp Tốt c chồng.",
  "Castle and keep Bxc6 in reserve. Re1 and c3 prepare d4, hitting the c5-pawn.":
    "Nhập thành và giữ Bxc6 làm phương án dự trữ. Re1 và c3 chuẩn bị d4, đánh vào Tốt c5.",
  "Castle quickly. Re1 and e5, or Bxc6 with b3 and Bb2, fight for the dark squares.":
    "Nhập thành nhanh. Re1 và e5, hoặc Bxc6 kèm b3 và Bb2, tranh giành các ô đen.",
  "The Alapin prepares d4 so White can recapture with a pawn. Black must hit the centre at once with ...d5 or ...Nf6.":
    "Alapin chuẩn bị d4 để Trắng ăn lại bằng Tốt. Đen phải đánh vào trung tâm ngay bằng ...d5 hoặc ...Nf6.",
  "The queen on d5 is exposed. Nf3, Be2 and O-O follow; after ...cxd4 cxd4 White has an isolated pawn but active pieces.":
    "Hậu ở d5 bị lộ. Tiếp theo là Nf3, Be2 và O-O; sau ...cxd4 cxd4, Trắng có Tốt cô lập nhưng quân hoạt động.",
  "Gain space with tempo. The d5-knight is well placed, but after ...cxd4 cxd4 White keeps e5 and a firm centre.":
    "Lấn không gian và giành nhịp. Mã d5 đứng tốt, nhưng sau ...cxd4 cxd4 Trắng giữ được e5 và trung tâm vững.",
  "The knight comes out first so f2-f4 stays available. White's aim is a kingside attack, not an open centre.":
    "Mã ra trước để vẫn có thể đi f2-f4. Mục tiêu của Trắng là tấn công cánh Vua, không phải mở trung tâm.",
  "The Grand Prix Attack: Nf3, Bc4 or Bb5, O-O, then Qe1-h4 or the f4-f5 break.":
    "Tấn công Grand Prix: Nf3, Bc4 hoặc Bb5, O-O, rồi Qe1-h4 hoặc đòn phá f4-f5.",
  "Against the fianchetto, Bb5 or Bc4, castling, d3 and Qe1-h4. The f5 break opens lines toward Black's king.":
    "Trước fianchetto, đi Bb5 hoặc Bc4, nhập thành, d3 và Qe1-h4. Đòn phá f5 mở đường tới Vua Đen.",
  "The Smith-Morra offers the d-pawn for quick development and open c- and d-files.":
    "Smith-Morra hiến Tốt d để phát triển nhanh và mở các cột c và d.",
  "Nf3, Bc4, O-O, Qe2 and Rd1 follow. Black's d-pawn and queen on the d-file feel the pressure.":
    "Tiếp theo là Nf3, Bc4, O-O, Qe2 và Rd1. Tốt d và Hậu Đen trên cột d chịu sức ép.",
  "Advance Variation. White grabs space and keeps the black knight off f6; Black answers ...Bf5 and ...e6, or ...c5 at once.":
    "Biến Tiến Tốt. Trắng lấn không gian và không cho Mã Đen ra f6; Đen đáp ...Bf5 và ...e6, hoặc ...c5 ngay.",
  "The Short system: Nf3, Be2, O-O and c3 or Nbd2-b3. Quiet, but Black's ...c5 break needs care.":
    "Hệ thống Short: Nf3, Be2, O-O và c3 hoặc Nbd2-b3. Nhẹ nhàng, nhưng đòn phá ...c5 của Đen cần được chuẩn bị kỹ.",
  "Take on c5. The pawn is hard for Black to win back cleanly, and Nf3, Be3 or Bb5+ help keep it.":
    "Ăn ở c5. Đen khó lấy lại con Tốt này một cách gọn gàng, và Nf3, Be3 hoặc Bb5+ giúp giữ nó.",
  "The knight goes to g5 instead of trading. After ...h6 the Alien Gambit sacrifices it on f7.":
    "Mã đi g5 thay vì đổi quân. Sau ...h6, Gambit Alien thí nó ở f7.",
  "The Alien Gambit: after ...Kxf7 Black's king is in the open and White plays Bc4+, Nf3 and Ne5 or Qe2. Objectively unsound; it works on the clock.":
    "Gambit Alien: sau ...Kxf7, Vua Đen bị phơi ra và Trắng đi Bc4+, Nf3 rồi Ne5 hoặc Qe2. Về lý thuyết không chính xác; hiệu quả khi đối thủ thiếu thời gian.",
  "Against 4...Bf5 the knight goes to g5 too, eyeing e6 and f7. Black's calm ...e6 and ...Nf6 are the best answers; after ...h6 the knight drops back to f3 and White plays for a small space edge.":
    "Trước 4...Bf5, Mã cũng đi g5, nhắm vào e6 và f7. Đen đáp tốt nhất bằng ...e6 và ...Nf6; sau ...h6 Mã lui về f3 và Trắng chơi để giành chút ưu thế không gian.",
  "Against 4...Nd7 the same jump is a sound main line: Bd3 and N1f3 follow, and Black must not play ...Ngf6? allowing Ne6.":
    "Trước 4...Nd7, cùng cú nhảy này là một biến chính đúng đắn: tiếp theo là Bd3 và N1f3, và Đen không được đi ...Ngf6? để Trắng có Ne6.",
  "Advance Variation. White grabs space and cramps Black's kingside; the c8-bishop stays shut in behind e6.":
    "Biến Tiến Tốt. Trắng lấn không gian và bó cánh Vua của Đen; Tượng c8 bị nhốt sau Tốt e6.",
  "Hold the base of the chain: c3 protects d4, and Nf3 adds a defender. Black piles up with ...Nc6 and ...Qb6.":
    "Giữ gốc chuỗi Tốt: c3 bảo vệ d4, và Nf3 thêm một quân phòng thủ. Đen dồn quân bằng ...Nc6 và ...Qb6.",
  "...Qb6 and ...Nge7-f5 all target d4. White answers with Be2, a3 and b4, or with Bd3 and the d4-pawn as bait.":
    "...Qb6 và ...Nge7-f5 đều nhắm vào d4. Trắng đáp bằng Be2, a3 và b4, hoặc bằng Bd3 và dùng Tốt d4 làm mồi.",
  "Against the Scandinavian, take and develop with tempo on the queen: Nc3, d4 and Nf3.":
    "Trước Scandinavian, ăn Tốt rồi phát triển kèm nhịp đuổi Hậu: Nc3, d4 và Nf3.",
  "The queen must move again. After ...Qa5, White plays d4, Nf3 and Bc4 or Bd2 with a lead in development.":
    "Hậu phải đi tiếp. Sau ...Qa5, Trắng đi d4, Nf3 và Bc4 hoặc Bd2 với phát triển vượt trước.",
  "Against the Alekhine, take the space Black offers: e5 chases the knight, and d4 and Nf3 build a solid centre.":
    "Trước Alekhine, nhận không gian Đen trao: e5 đuổi Mã, rồi d4 và Nf3 dựng trung tâm vững.",
  "The Modern line: no overextension. Be2, O-O and c4 at the right moment.":
    "Biến Hiện đại: không dàn quân quá rộng. Be2, O-O và c4 vào đúng lúc.",
  "Against the Pirc, the 150 Attack: Qd2, Bh6 and h4-h5 against the castled king.":
    "Trước Pirc là Tấn công 150: Qd2, Bh6 và h4-h5 nhắm vào Vua đã nhập thành.",
  "Against the Modern, the same plan: Be3, Qd2 and a quick kingside attack, with f3 or f4 in reserve.":
    "Trước Modern, vẫn kế hoạch đó: Be3, Qd2 và tấn công nhanh cánh Vua, giữ f3 hoặc f4 làm phương án dự trữ.",
  "1.Nf3 keeps every option. White waits to see Black's set-up before choosing a pawn centre.":
    "1.Nf3 giữ mọi lựa chọn. Trắng chờ xem thế trận của Đen trước khi chọn trung tâm Tốt.",
  "The Réti proper: the c-pawn hits d5 from the side. If Black holds with ...e6 or ...c6, g3 and Bg2 add pressure on the long diagonal.":
    "Réti đích thực: Tốt c đánh vào d5 từ bên cánh. Nếu Đen giữ bằng ...e6 hoặc ...c6, g3 và Bg2 thêm sức ép trên đường chéo dài.",
  "A flexible fianchetto: Bg2, O-O, then d3 and e4 (King's Indian Attack) or c4 and d4 (Catalan-like).":
    "Fianchetto linh hoạt: Bg2, O-O, rồi d3 và e4 (Tấn công Đông Ấn) hoặc c4 và d4 (kiểu Catalan).",
  "1.b3 prepares Bb2: the bishop controls the long diagonal and e5 in particular.":
    "1.b3 chuẩn bị Bb2: Tượng kiểm soát đường chéo dài, đặc biệt là ô e5.",
  "The bishop hits e5 at once. After ...Nc6, e3, Bb5 and Nf3 or Ne2 keep the pressure.":
    "Tượng đánh e5 ngay. Sau ...Nc6, e3, Bb5 và Nf3 hoặc Ne2 duy trì sức ép.",
  "Against ...d5, Nf3, e3 and c4: a reversed Queen's Indian with an extra tempo.":
    "Trước ...d5 là Nf3, e3 và c4: một ván Đông Ấn Hậu đảo màu, hơn một nhịp.",
  "The Bird grabs e5, like a Dutch with an extra tempo. White builds Nf3 and g3 or e3 and b3, then attacks on the kingside.":
    "Bird chiếm e5, như Phòng thủ Hà Lan hơn một nhịp. Trắng dựng Nf3 và g3 hoặc e3 và b3, rồi tấn công cánh Vua.",
  "From's Gambit: take it. After ...d6 exd6 Bxd6 Black has active pieces; Nf3 next stops ...Qh4+ and the ...g5 ideas.":
    "Gambit From: ăn đi. Sau ...d6 exd6 Bxd6, quân Đen hoạt động; nước sau Nf3 chặn ...Qh4+ và các ý tưởng ...g5.",
  "Leningrad style with g3, Bg2, O-O and d3, or a Stonewall with e3, b3 and Bb2.":
    "Kiểu Leningrad với g3, Bg2, O-O và d3, hoặc Stonewall với e3, b3 và Bb2.",
  "The Trompowsky hits the knight before Black can settle into ...e6 or ...g6. Bxf6 damages Black's pawns; ...Ne4 gets the knight chased.":
    "Trompowsky đánh vào Mã trước khi Đen kịp dàn ...e6 hoặc ...g6. Bxf6 phá cấu trúc Tốt của Đen; ...Ne4 thì Mã bị đuổi.",
  "The bishop steps aside; f3 next chases the knight from e4, and e4 builds a centre.":
    "Tượng tránh sang bên; nước sau f3 đuổi Mã khỏi e4, rồi e4 dựng trung tâm.",
  "Take the centre. After ...h6 Bxf6 Qxf6, White has a pawn centre and quick development for the bishop pair.":
    "Chiếm trung tâm. Sau ...h6 Bxf6 Qxf6, Trắng có trung tâm Tốt và phát triển nhanh, đổi lại Đen có cặp Tượng.",
  "The Blackmar-Diemer offers the e-pawn so that f3 can open the f-file: development and attack for a pawn.":
    "Blackmar-Diemer hiến Tốt e để f3 mở cột f: phát triển và tấn công đổi lấy một Tốt.",
  "Offer the second pawn. After ...exf3 Nxf3, White has a big lead in development, the f-file and ideas of Bd3, O-O and Ne5.":
    "Hiến Tốt thứ hai. Sau ...exf3 Nxf3, Trắng phát triển vượt trước rõ rệt, có cột f và các ý tưởng Bd3, O-O và Ne5.",
  "Both defences let White build a centre and then hit it. Nc3 keeps e4 in view.":
    "Cả hai cách phòng thủ đều để Trắng dựng trung tâm rồi mới đánh vào nó. Nc3 nhắm sẵn tới e4.",
  "Against the King's Indian, take the full centre; Nf3, Be2 and O-O is the Classical set-up.":
    "Trước Đông Ấn Vua, chiếm trọn trung tâm; Nf3, Be2 và O-O là thế trận Cổ điển.",
  "The Classical: after ...O-O Be2 e5 O-O, White plays on the queenside with b4 and c5, or d5 and Ne1-d3.":
    "Biến Cổ điển: sau ...O-O Be2 e5 O-O, Trắng chơi bên cánh Hậu với b4 và c5, hoặc d5 và Ne1-d3.",
  "Against the Grünfeld, the Exchange Variation: take on d5, then e4 builds a big centre for Black to attack with ...c5 and ...Bg7.":
    "Trước Grünfeld là biến Đổi quân: ăn ở d5, rồi e4 dựng trung tâm lớn để Đen tấn công bằng ...c5 và ...Bg7.",
  "The knight must move. After ...Nxc3 bxc3 the c3- and d4-pawns hold the centre; Bc4 and Ne2, or Nf3 and Be3, follow.":
    "Mã phải đi. Sau ...Nxc3 bxc3, Tốt c3 và d4 giữ trung tâm; tiếp theo là Bc4 và Ne2, hoặc Nf3 và Be3.",
  "1...e5 claims the same central space as White. The aims: quick development, castling, and the ...d5 break whenever it works.":
    "1...e5 giành cùng không gian trung tâm như Trắng. Mục tiêu: phát triển nhanh, nhập thành, và đòn phá ...d5 bất cứ khi nào khả thi.",
  "Ask the bishop at once. Bxc6 gives up the bishop pair; after Ba4 Black keeps ...b5 in reserve.":
    "Hỏi Tượng ngay. Bxc6 thì Trắng mất cặp Tượng; sau Ba4, Đen giữ ...b5 làm phương án dự trữ.",
  "The Closed Spanish: ...b5, ...d6 and ...O-O, then ...Na5 and ...c5, or ...Re8 and ...Bf8 to hold e5.":
    "Tây Ban Nha Đóng: ...b5, ...d6 và ...O-O, rồi ...Na5 và ...c5, hoặc ...Re8 và ...Bf8 để giữ e5.",
  "Against the Italian, the bishop mirrors White's. After c3 and d3, ...Nf6, ...d6, ...a6 and ...Ba7 keep it safe from d4 and b4.":
    "Trước Italian, Tượng đối xứng với Tượng Trắng. Sau c3 và d3, ...Nf6, ...d6, ...a6 và ...Ba7 giữ nó an toàn trước d4 và b4.",
  "Against the Scotch, take and hit e4 at once; ...Bb4 and ...d5 often follow.":
    "Trước Scotch, ăn Tốt rồi đánh e4 ngay; tiếp theo thường là ...Bb4 và ...d5.",
  "The Two Knights counterattacks e4 at once. It invites Ng5 against f7, and Black must know the answer.":
    "Phòng thủ Hai Mã phản công e4 ngay. Nó mời Trắng đi Ng5 đánh f7, và Đen phải biết cách đáp.",
  "Block the bishop. After exd5 Black does not take back with the knight, because Nxf7 or d4 is dangerous.":
    "Chặn Tượng. Sau exd5, Đen không ăn lại bằng Mã, vì Nxf7 hoặc d4 rất nguy hiểm.",
  "The main line: hit the bishop, give a pawn and gain time. After Bb5+ c6 dxc6 bxc6 Black has open lines and quick development.":
    "Biến chính: đánh Tượng, bỏ một Tốt và giành nhịp. Sau Bb5+ c6 dxc6 bxc6, Đen có các đường mở và phát triển nhanh.",
  "Take. After e5, ...d5 hits the bishop; after O-O, ...Nxe4 or ...Bc5 lead to open, tactical play.":
    "Ăn Tốt. Sau e5, ...d5 đánh Tượng; sau O-O, ...Nxe4 hoặc ...Bc5 dẫn tới thế mở, nhiều chiến thuật.",
  "Against the quiet d3, a Giuoco Pianissimo: ...d6, ...O-O and ...a6 keep things solid.":
    "Trước nước êm d3 là Giuoco Pianissimo: ...d6, ...O-O và ...a6 giữ thế cờ vững chắc.",
  "The Petrov counterattacks e4 instead of defending e5. Solid and symmetrical: a favourite of players who want safety with chances.":
    "Petrov phản công e4 thay vì bảo vệ e5. Vững chắc và đối xứng: lựa chọn ưa thích của người muốn an toàn mà vẫn có cơ hội.",
  "Do not take on e4 at once: ...Nxe4 runs into Qe2. First ...d6 chases the knight, then ...Nxe4.":
    "Đừng ăn e4 ngay: ...Nxe4 gặp Qe2. Trước hết ...d6 đuổi Mã, rồi mới ...Nxe4.",
  "Material is level. Black develops ...d5, ...Bd6 and ...O-O, keeping the knight on e4 while it is safe.":
    "Vật chất cân bằng. Đen phát triển ...d5, ...Bd6 và ...O-O, giữ Mã ở e4 chừng nào nó còn an toàn.",
  "Against 3.d4, take on e4. After Bd3, ...d5 holds the knight and Black develops freely.":
    "Trước 3.d4, ăn ở e4. Sau Bd3, ...d5 giữ Mã và Đen phát triển thoải mái.",
  "The Philidor defends e5 with a pawn. Solid but passive: Black aims for ...Nbd7, ...Be7, ...O-O and ...c6, holding e5.":
    "Philidor bảo vệ e5 bằng Tốt. Vững nhưng thụ động: Đen nhắm tới ...Nbd7, ...Be7, ...O-O và ...c6 để giữ e5.",
  "...Nf6 first, so that after Nc3 the knight on d7 holds e5 without allowing dxe5 dxe5 Qxd8+.":
    "Đi ...Nf6 trước, để sau Nc3 thì Mã d7 giữ e5 mà không cho phép dxe5 dxe5 Qxd8+.",
  "The Hanham: ...Be7, ...O-O, ...c6 and ...Qc7. Watch Bc4 and Ng5 against f7.":
    "Thế trận Hanham: ...Be7, ...O-O, ...c6 và ...Qc7. Cẩn thận với Bc4 và Ng5 nhắm vào f7.",
  "The Stafford gives a pawn for quick development and traps. Objectively dubious; White's best is Nxc6 and calm development.":
    "Stafford bỏ một Tốt để phát triển nhanh và giăng bẫy. Về lý thuyết đáng ngờ; cách tốt nhất của Trắng là Nxc6 và phát triển bình tĩnh.",
  "The Elephant Gambit hits e4 at once. Black accepts a slightly worse position for fast, open play.":
    "Gambit Voi đánh vào e4 ngay. Đen chấp nhận thế cờ hơi kém để có lối chơi nhanh và mở.",
  "The critical answer. Black chooses ...e4, gaining space with tempo, or ...Bd6, defending e5 and developing.":
    "Cách đáp then chốt. Đen chọn ...e4 để lấn không gian kèm nhịp, hoặc ...Bd6 để giữ e5 và phát triển.",
  "The Accelerated Dragon: the bishop reaches g7 before ...d6, so Black can later play ...d5 in one go. The Yugoslav Attack is less effective here.":
    "Accelerated Dragon: Tượng tới g7 trước ...d6, nên về sau Đen có thể đi ...d5 một bước. Tấn công Nam Tư kém hiệu quả hơn ở đây.",
  "The Maróczy Bind: c4 and e4 clamp d5. Black plays ...Bg7, ...Nf6, ...d6 and ...O-O, then ...a5, ...Nd7-c5 or ...f5 to loosen the bind.":
    "Maróczy Bind: c4 và e4 kẹp chặt ô d5. Đen đi ...Bg7, ...Nf6, ...d6 và ...O-O, rồi ...a5, ...Nd7-c5 hoặc ...f5 để nới thế kẹp.",
  "The Hyper-Accelerated move order: ...g6 at move two keeps ...Nc6 and ...d5 options; after d4 cxd4 Nxd4 Nc6 it transposes.":
    "Thứ tự nước Hyper-Accelerated: ...g6 ngay nước thứ hai, giữ các lựa chọn ...Nc6 và ...d5; sau d4 cxd4 Nxd4 Nc6 sẽ chuyển về biến chính.",
  "Against the Rossolimo, fianchetto anyway: ...Bg7 and ...Nf6, or ...e5 with ...Nge7. If Bxc6, take back towards the centre with ...dxc6.":
    "Trước Rossolimo vẫn fianchetto: ...Bg7 và ...Nf6, hoặc ...e5 kèm ...Nge7. Nếu Bxc6, ăn lại về phía trung tâm bằng ...dxc6.",
  "The Taimanov: ...e6 and ...Nc6 keep the d-pawn back, so Black can use c7, a6 and b4 before deciding the centre.":
    "Taimanov: ...e6 và ...Nc6 giữ Tốt d lại, nên Đen có thể dùng các ô c7, a6 và b4 trước khi quyết định trung tâm.",
  "The queen watches e5 and c3; ...a6, ...Nf6 and ...Bb4 or ...b5 follow.":
    "Hậu canh e5 và c3; tiếp theo là ...a6, ...Nf6 và ...Bb4 hoặc ...b5.",
  "Stop Nd6+. After c4, ...Nf6, ...a6 and ...Be7 give a Hedgehog-like set-up.":
    "Chặn Nd6+. Sau c4, ...Nf6, ...a6 và ...Be7 tạo thế trận kiểu Nhím.",
  "Against the English Attack (Be3, Qd2, O-O-O), Black counters with ...Nf6 and ...Bb4, or ...b5 and ...Bb7.":
    "Trước Tấn công Anh (Be3, Qd2, O-O-O), Đen phản công bằng ...Nf6 và ...Bb4, hoặc ...b5 và ...Bb7.",
  "The Scandinavian challenges e4 at once. After exd5 Black takes back with the queen, losing a tempo for a clear, easy structure.":
    "Scandinavian thách thức e4 ngay. Sau exd5, Đen ăn lại bằng Hậu, mất một nhịp để có cấu trúc rõ ràng, dễ chơi.",
  "The main square: the queen pins the c3-knight and stays out of the way. ...Nf6, ...c6 and ...Bf5 or ...Bg4 follow.":
    "Ô chính: Hậu ghim Mã c3 và tránh khỏi đường đi của quân khác. Tiếp theo là ...Nf6, ...c6 và ...Bf5 hoặc ...Bg4.",
  "The Alekhine invites White's pawns forward so they can be attacked. The knight gets chased, but the e5-pawn becomes a target.":
    "Alekhine mời Tốt Trắng tiến lên để tấn công chúng. Mã bị đuổi, nhưng Tốt e5 trở thành mục tiêu.",
  "Hit e5 at once. If White overextends with c4 and f4 (Four Pawns), ...dxe5, ...Bf5 and ...Nc6 attack the centre.":
    "Đánh e5 ngay. Nếu Trắng dàn quá rộng với c4 và f4 (Bốn Tốt), ...dxe5, ...Bf5 và ...Nc6 tấn công trung tâm.",
  "Pin the knight that defends e5. ...e6, ...Be7 and ...Nc6 add pressure while Black stays solid.":
    "Ghim con Mã đang bảo vệ e5. ...e6, ...Be7 và ...Nc6 tăng sức ép mà Đen vẫn vững.",
  "The Pirc lets White build a centre, then hits it from the flanks with ...Bg7, ...O-O and ...c5 or ...e5.":
    "Pirc để Trắng dựng trung tâm, rồi đánh vào nó từ hai cánh bằng ...Bg7, ...O-O và ...c5 hoặc ...e5.",
  "The Austrian Attack threatens e5. After Nf3 O-O, Black strikes with ...c5 or ...Na6 and ...c5.":
    "Tấn công Áo đe doạ e5. Sau Nf3 O-O, Đen đánh bằng ...c5 hoặc ...Na6 rồi ...c5.",
  "The 150 Attack: Qd2, Bh6 and h4. Black often answers ...c6 and ...b5, playing on the queenside before castling.":
    "Tấn công 150: Qd2, Bh6 và h4. Đen thường đáp ...c6 và ...b5, chơi bên cánh Hậu trước khi nhập thành.",
  "The Modern: the bishop goes to g7 before any knight comes out. Black keeps every structure open.":
    "Modern: Tượng lên g7 trước khi Mã nào ra. Đen giữ mọi cấu trúc để ngỏ.",
  "The bishop hits d4 at once. White may take a big centre; Black's plan is to undermine it with ...c5 or ...e5.":
    "Tượng đánh vào d4 ngay. Trắng có thể chiếm trung tâm lớn; kế hoạch của Đen là phá nó bằng ...c5 hoặc ...e5.",
  "Flexible: ...a6 and ...b5, or ...c6 and ...d5. Black waits to see where White's pieces go.":
    "Linh hoạt: ...a6 và ...b5, hoặc ...c6 và ...d5. Đen chờ xem quân Trắng đi đâu.",
  "The French: ...d5 next challenges e4 with the e-pawn behind it. The price is a shut-in c8-bishop; the reward is a very solid structure.":
    "Phòng thủ Pháp: nước sau ...d5 thách thức e4 với Tốt e đứng sau hỗ trợ. Cái giá là Tượng c8 bị nhốt; đổi lại là cấu trúc rất vững.",
  "Against the Advance, hit the chain at its base: ...c5, ...Nc6 and ...Qb6 all target d4.":
    "Trước biến Tiến Tốt, đánh vào gốc chuỗi Tốt: ...c5, ...Nc6 và ...Qb6 đều nhắm vào d4.",
  "Against the Tarrasch, ...c5 at once. After exd5 exd5 Black may get an isolated d-pawn but free piece play.":
    "Trước Tarrasch, đi ...c5 ngay. Sau exd5 exd5, Đen có thể mang Tốt d cô lập nhưng quân được tự do.",
  "The Classical: the knight attacks e4. White chooses Bg5 or e5.":
    "Biến Cổ điển: Mã tấn công e4. Trắng chọn Bg5 hoặc e5.",
  "The Steinitz: ...c5, ...Nc6 and ...Qb6 attack d4, while White supports it with f4 and Nf3.":
    "Biến Steinitz: ...c5, ...Nc6 và ...Qb6 tấn công d4, trong khi Trắng hỗ trợ nó bằng f4 và Nf3.",
  "The Exchange French: symmetrical, with the e-file open. ...Bd6, ...Nf6 and ...O-O, and the c8-bishop is free now.":
    "Pháp Đổi quân: đối xứng, cột e mở. ...Bd6, ...Nf6 và ...O-O, và Tượng c8 giờ đã được tự do.",
  "1...Nc6 hits d4 and e5 and keeps Black's options wide: ...d5, ...e5 or ...d6.":
    "1...Nc6 đánh vào d4 và e5, giữ nhiều lựa chọn cho Đen: ...d5, ...e5 hoặc ...d6.",
  "Hit the centre. After e5, ...Bf5, ...e6 and ...f6 give a French with the light bishop outside the chain.":
    "Đánh vào trung tâm. Sau e5, ...Bf5, ...e6 và ...f6 tạo thế Phòng thủ Pháp với Tượng ô trắng ở ngoài chuỗi Tốt.",
  "Against 2.Nf3, ...d6 and ...Nf6 with a Pirc-like set-up, or ...e5 to return to open games.":
    "Trước 2.Nf3, ...d6 và ...Nf6 với thế trận kiểu Pirc, hoặc ...e5 để quay về các ván mở.",
  "The Queen's Gambit Declined holds d5 with ...e6. Black develops ...Nf6, ...Be7 and ...O-O, then frees the game with ...c5 or ...e5.":
    "Gambit Hậu Từ chối giữ d5 bằng ...e6. Đen phát triển ...Nf6, ...Be7 và ...O-O, rồi giải phóng thế cờ bằng ...c5 hoặc ...e5.",
  "Unpin calmly. ...O-O, ...h6 and ...b6 (Tartakower), or ...Nbd7 and ...c6.":
    "Gỡ ghim bình tĩnh. ...O-O, ...h6 và ...b6 (Tartakower), hoặc ...Nbd7 và ...c6.",
  "The Carlsbad structure: White plans the minority attack with b4-b5; Black plays for ...Ne4, ...f5 or a kingside attack.":
    "Cấu trúc Carlsbad: Trắng định tấn công thiểu số bằng b4-b5; Đen chơi ...Ne4, ...f5 hoặc tấn công cánh Vua.",
  "Keep the system: ...O-O, then ...Nbd7 and ...c5, or ...dxc4 and ...c5 to free the c8-bishop.":
    "Giữ hệ thống: ...O-O, rồi ...Nbd7 và ...c5, hoặc ...dxc4 và ...c5 để giải phóng Tượng c8.",
  "The Slav defends d5 with the c-pawn and keeps the c8-bishop free for f5 or g4.":
    "Slav bảo vệ d5 bằng Tốt c và giữ Tượng c8 tự do để ra f5 hoặc g4.",
  "Take the pawn. White spends a tempo on a4 to stop ...b5, and the bishop comes to f5.":
    "Ăn Tốt. Trắng mất một nhịp đi a4 để chặn ...b5, và Tượng ra f5.",
  "The main line: ...e6, ...Bb4 and ...O-O. White wins the pawn back with e3 and Bxc4, or with Ne5 and f3.":
    "Biến chính: ...e6, ...Bb4 và ...O-O. Trắng lấy lại Tốt bằng e3 và Bxc4, hoặc bằng Ne5 và f3.",
  "Against the quiet e3, the bishop gets out before ...e6. If Nh4, ...Bg6 or ...Be4 keeps it.":
    "Trước nước êm e3, Tượng ra ngoài trước ...e6. Nếu Nh4, ...Bg6 hoặc ...Be4 giữ được nó.",
  "The Exchange Slav: symmetrical. ...Nc6, ...Nf6 and ...Bf5 copy White's development; careful, White has the extra tempo.":
    "Slav Đổi quân: đối xứng. ...Nc6, ...Nf6 và ...Bf5 phát triển theo Trắng; cẩn thận, Trắng hơn một nhịp.",
  "The Semi-Slav: ...c6 and ...e6 make an unbreakable centre, with ...dxc4 and ...b5 ready.":
    "Semi-Slav: ...c6 và ...e6 tạo trung tâm không thể phá, sẵn sàng ...dxc4 và ...b5.",
  "The Meran: after Bxc4, ...b5 gains time, then ...Bb7, ...a6 and ...c5 free the game.":
    "Meran: sau Bxc4, ...b5 giành nhịp, rồi ...Bb7, ...a6 và ...c5 giải phóng thế cờ.",
  "The Moscow: ask the bishop. After Bxf6 Qxf6 Black has the bishop pair; after Bh4, ...dxc4 and ...g5 lead to sharp play.":
    "Biến Moscow: hỏi Tượng. Sau Bxf6 Qxf6, Đen có cặp Tượng; sau Bh4, ...dxc4 và ...g5 dẫn tới thế cờ sắc bén.",
  "The QGA takes the pawn without trying to keep it. Black gets free development and hits d4 with ...c5 or ...e5.":
    "Gambit Hậu Chấp nhận ăn Tốt mà không cố giữ nó. Đen phát triển thoải mái và đánh d4 bằng ...c5 hoặc ...e5.",
  "Hit the big centre at once: after Nf3, ...exd4 and ...Bb4+; after d5, ...Nf6 and ...Bc5.":
    "Đánh ngay vào trung tâm lớn: sau Nf3 là ...exd4 và ...Bb4+; sau d5 là ...Nf6 và ...Bc5.",
  "The classical main line: ...a6, ...b5 and ...Bb7, or ...Nc6 and ...cxd4, leaving White an isolated pawn.":
    "Biến chính cổ điển: ...a6, ...b5 và ...Bb7, hoặc ...Nc6 và ...cxd4, để Trắng mang Tốt cô lập.",
  "The Queen's Indian controls e4 from b7. Black aims for ...Bb7, ...Be7, ...O-O and ...d5 or ...c5.":
    "Đông Ấn Hậu kiểm soát e4 từ b7. Đen nhắm tới ...Bb7, ...Be7, ...O-O và ...d5 hoặc ...c5.",
  "Hit c4 so White must defend it with b3, Qa4 or Qc2; then ...Bb4+ and ...c6 with ...d5.":
    "Đánh vào c4 để Trắng phải bảo vệ bằng b3, Qa4 hoặc Qc2; rồi ...Bb4+ và ...c6 kèm ...d5.",
  "Against the Petrosian, ...d5 and ...Be7, or ...Ne4 to control e4.":
    "Trước Petrosian, đi ...d5 và ...Be7, hoặc ...Ne4 để kiểm soát e4.",
  "Pin the knight as in the Nimzo-Indian: ...Bb7, ...O-O and ...Bxc3 when it damages White's pawns.":
    "Ghim Mã như trong Nimzo-Indian: ...Bb7, ...O-O và ...Bxc3 khi nó làm hỏng cấu trúc Tốt của Trắng.",
  "The Grünfeld gives White a big centre, then attacks it with pieces and the ...c5 break. The g7-bishop is the key piece.":
    "Grünfeld để Trắng có trung tâm lớn, rồi tấn công nó bằng quân và đòn phá ...c5. Tượng g7 là quân then chốt.",
  "The Exchange Variation: ...c5, ...Nc6, ...Bg4 and ...Qa5 attack d4. White's centre looks big but needs constant care.":
    "Biến Đổi quân: ...c5, ...Nc6, ...Bg4 và ...Qa5 tấn công d4. Trung tâm Trắng trông lớn nhưng cần được chăm sóc liên tục.",
  "Against Bf4, ...O-O and ...c5. A pawn sacrifice for activity is often part of the deal.":
    "Trước Bf4, đi ...O-O và ...c5. Bỏ một Tốt để quân hoạt động thường là một phần của kế hoạch.",
  "Against quiet lines, ...O-O and then ...dxc4 or ...c6 to keep d5.":
    "Trước các biến êm, đi ...O-O rồi ...dxc4 hoặc ...c6 để giữ d5.",
  "The Budapest gives a pawn to fight 1.d4 with open lines. Black usually wins it back with ...Ng4, ...Nc6 and ...Bb4+.":
    "Budapest bỏ một Tốt để chống 1.d4 bằng các đường mở. Đen thường lấy lại nó bằng ...Ng4, ...Nc6 và ...Bb4+.",
  "The knight attacks e5; ...Nc6 and ...Qe7 add to it. White can defend for a while, but the pawn usually falls.":
    "Mã tấn công e5; ...Nc6 và ...Qe7 tăng thêm sức ép. Trắng có thể giữ được một lúc, nhưng con Tốt thường bị mất.",
  "Pile up on e5: ...Bb4+ and ...Qe7 follow, and Black gets the pawn back with active pieces.":
    "Dồn quân vào e5: tiếp theo là ...Bb4+ và ...Qe7, và Đen lấy lại Tốt với quân hoạt động.",
  "Take the pawn. White has a big centre, but the e5-knight is strong and ...Bc5 or ...Ng6 keep it active.":
    "Ăn Tốt. Trắng có trung tâm lớn, nhưng Mã e5 rất mạnh và ...Bc5 hoặc ...Ng6 giữ nó hoạt động.",
  "The Dutch fights for e4 with the f-pawn. Black gets kingside space and attacking chances for a slightly loose king.":
    "Phòng thủ Hà Lan tranh ô e4 bằng Tốt f. Đen có không gian cánh Vua và cơ hội tấn công, đổi lại Vua hơi lỏng.",
  "The Leningrad: ...Bg7, ...O-O and ...d6, then ...Qe8 and ...e5, or ...c6 and ...Qa5. The g7-bishop keeps the king safe.":
    "Leningrad: ...Bg7, ...O-O và ...d6, rồi ...Qe8 và ...e5, hoặc ...c6 và ...Qa5. Tượng g7 giữ Vua an toàn.",
  "Against the Staunton Gambit, take the pawn. After Nc3 Nf6 Bg5, ...Nc6 or ...e6, keeping it or giving it back for development.":
    "Trước Gambit Staunton, ăn Tốt. Sau Nc3 Nf6 Bg5 là ...Nc6 hoặc ...e6, giữ Tốt hoặc trả lại để phát triển.",
  "The Englund Gambit gives a pawn for traps. Objectively bad, but White can fall into ...Qe7, ...Qb4+ and ...Qxb2 tricks.":
    "Gambit Englund bỏ một Tốt để giăng bẫy. Về lý thuyết là kém, nhưng Trắng có thể sập bẫy ...Qe7, ...Qb4+ và ...Qxb2.",
  "The main trap: after Bf4? Qb4+ hits b2 and f4 at once. White should defend with Qd5 or Nc3.":
    "Bẫy chính: sau Bf4? Qb4+ đánh b2 và f4 cùng lúc. Trắng nên phòng thủ bằng Qd5 hoặc Nc3.",
  "Against the English, take the centre with ...e5: a Sicilian with colours reversed. Black develops ...Nf6, ...Nc6 and ...Bb4 or ...d5.":
    "Trước English, chiếm trung tâm bằng ...e5: một ván Sicilian đảo màu. Đen phát triển ...Nf6, ...Nc6 và ...Bb4 hoặc ...d5.",
  "...Bb4 and ...O-O, or ...d5 if White allows it; Black's pieces come out naturally.":
    "...Bb4 và ...O-O, hoặc ...d5 nếu Trắng cho phép; quân Đen ra một cách tự nhiên.",
  "Against the Réti, take the centre with ...d5. After c4, Black chooses ...e6 or ...c6 for a solid Queen's Gambit type position.":
    "Trước Réti, chiếm trung tâm bằng ...d5. Sau c4, Đen chọn ...e6 hoặc ...c6 để có thế cờ vững kiểu Gambit Hậu.",
};

/** Course titles that read better translated (the rest are opening names, kept as they are). */
export const COURSE_TITLE_VI: Record<string, string> = {
  "course_vs_caro_kann": "Trắng đối đầu Caro-Kann",
  "course_caro_kann_gambits": "Caro-Kann: tấn công Ng5 và Gambit Alien",
  "course_vs_french": "Trắng đối đầu Phòng thủ Pháp",
  "course_vs_scandi_alekhine_pirc": "Trắng đối đầu Scandinavian, Alekhine và Pirc",
  "course_vs_kid_grunfeld": "Trắng đối đầu Đông Ấn Vua và Grünfeld",
  "course_e4_e5_black": "1.e4 e5 cho Đen",
  "course_vs_english_reti": "Đen đối đầu English và Réti"
};
