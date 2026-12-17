# Chess Compass — Tài liệu Thuật toán & Logic Cốt lõi

Tài liệu này mô tả chi tiết các thuật toán và luồng xử lý chính đang vận hành trong **Chess Compass**, dùng cho trao đổi kỹ thuật và giới thiệu sản phẩm.

---

## 1. Kho khai cuộc dạng Đồ thị (Transposition-aware DAG)

- **File nguồn**: `lib/chess/dag.ts`, `lib/chess/pgnParser.ts`, `lib/chess/chapterTree.ts`
- **Vấn đề giải quyết**: Trong cờ vua, nhiều thứ tự nước đi khác nhau có thể dẫn về **cùng một thế cờ** (*transposition*). Cây PGN truyền thống lưu trùng lặp các nhánh này, khiến người học phải học lại cùng một thế cờ nhiều lần.
- **Cách hoạt động**:
  - Mỗi thế cờ được chuẩn hóa thành **FEN 4 trường** (`piece placement`, `active color`, `castling`, `en passant`) làm ID nút (`nodeId`) trong đồ thị có hướng không chu trình (**DAG**).
  - Các nước đi là các cạnh (`edge`) nối `fromNodeId → toNodeId` gắn với `repertoireId`, `san`, `uci` và `annotation`.
  - Khi import PGN hoặc sách từ Thư viện, hệ thống tự động gộp các thế cờ trùng nhau và gom nhóm thành các **Chương (Chapters)** theo tên khai cuộc ECO (`lib/chess/openings.ts`, 3.865+ biến ECO).
  - Khi lưu lên **Cloudflare D1**, các gói nước đi lớn được chia nhỏ thành từng batch **150 nước/request** (`batchRecordMovesInD1` trong `lib/db/client.ts`) để đảm bảo độ tin cậy và tốc độ.

---

## 2. Lịch ôn tập ngắt quãng (FSRS-6)

- **File nguồn**: `lib/fsrs/scheduler.ts`
- **Cách hoạt động**:
  - Mỗi vị trí cần học của người dùng trong kho khai cuộc tương ứng với một thẻ ôn tập (`Card`) lưu các tham số: `stability` (độ bền trí nhớ), `difficulty` (độ khó), `reps`, `lapses`, `state` (`New`, `Learning`, `Review`, `Relearning`), và `due`.
  - Khi người dùng trả lời trong chế độ **Học (`Learn`)** hoặc **Ôn tập (`Review`)**:
    - Đi đúng ngay → `Good` (tăng `stability` và khoảng cách ngày ôn tiếp theo).
    - Dùng gợi ý (`Hint`) → `Hard`.
    - Đi sai → `Again` (tăng `lapses`, đưa lại vào hàng đợi ôn sớm).
  - **Giới hạn Free vs Pro**:
    - Người dùng Free được import **100% toàn bộ sách khai cuộc** để xem cấu trúc biến, và học/ôn miễn phí tối đa **200 nước đầu tiên** (`FREE_LIMITS.lines = 200`). Các chương vượt mốc 200 nước sẽ hiển thị hộp thoại nâng cấp khi người dùng bấm học/ôn.

---

## 3. Hệ thống Engine Stockfish đa tầng

- **File nguồn**: `lib/chess/stockfish.ts`, `services/stockfish/server.mjs`
- **Thứ tự ưu tiên đánh giá thế cờ** (`evaluateFenWithStockfish` & `evaluateBatchWithStockfish`):
  1. **Lichess Cloud Eval** (MultiPV = 3): trả về tức thì cho các thế cờ đã có sẵn trong cache cộng đồng (chủ yếu khai cuộc).
  2. **Railway Stockfish NNUE Cloud** (`POST /eval`, `POST /eval-batch`): microservice C++ native đa luồng (`Threads=2`, `Hash=256MB`) xử lý nhanh các thế cờ trung cuộc/tàn cuộc chưa có trên Lichess.
  3. **`stockfish-19-lite` WASM**: chạy trực tiếp trên trình duyệt người dùng làm lớp dự phòng tự động nếu không có kết nối cloud.

---

## 4. Chấm điểm & Phân loại nước đi (Game Review)

- **File nguồn**: `lib/chess/moveGrading.ts`, `lib/chess/gameReview.ts`
- **Quy đổi điểm sang xác suất thắng (`Win%`)**:
  - Chuyển điểm centipawn (`cp`) hoặc chiếu hết (`mate`) sang xác suất thắng theo đường cong logistic:
    $$\text{WinChances}(cp) = \frac{2}{1 + e^{-0.00368208 \cdot cp}} - 1$$
  - Độ sụt giảm xác suất thắng sau nước đi: $\text{drop} = \max(0, \text{Win\%}_{\text{before}} - \text{Win\%}_{\text{after}})$.
- **Ngưỡng phân loại nước đi**:
  - `Forced`: Chỉ có 1 nước đi hợp lệ.
  - `Book`: Nằm trong sách khai cuộc và $\text{drop} \le 2.5\%$.
  - `Best`: Trùng nước mạnh nhất của engine (`top1`) hoặc chiếu hết ngay.
  - `Excellent`: $\text{drop} < 2\%$ (hoặc giữ chiếu hết trong $\le \text{bestMate} + 1$).
  - `Good`: $2\% \le \text{drop} < 5\%$.
  - `Inaccuracy`: $5\% \le \text{drop} < 10\%$.
  - `Mistake`: $10\% \le \text{drop} < 20\%$.
  - `Blunder`: $\text{drop} \ge 20\%$ (trừ trường hợp sau nước đi vẫn thắng áp đảo $\ge +600\text{ cp}$ thì hạ xuống `Good`, hoặc đã thua sâu $\le -600\text{ cp}$ từ trước thì tính `Mistake`).
  - `Miss`: Đối thủ vừa mắc `Mistake`/`Blunder` tạo cơ hội $\ge 150\text{ cp}$, nhưng người chơi bỏ lỡ với $\text{drop} \ge 10\%$.
- **Độ chính xác toàn ván (`Accuracy%`)**: Kết hợp trung bình trọng số theo độ biến động thế cờ (*volatility-weighted mean*) và trung bình điều hòa (*harmonic mean*) để một sai lầm lớn không bị che lấp bởi nhiều nước dễ.

---

## 5. Đối chiếu ván đấu & Ôn lỗi sai (Deviations & Mistake Review)

- **Đối chiếu ván đấu với kho khai cuộc** (`lib/chess/repertoireWalk.ts`):
  - Duyệt từng nước của ván đấu thực tế qua DAG của các kho khai cuộc cùng màu quân, chọn kho khớp sâu nhất.
  - **Ngưỡng khớp tối thiểu**: yêu cầu khớp tối thiểu **3 plies** với quân **Trắng** (ví dụ `1. e4 e5 2. Nc3` mới tính vào Vienna Game) và **2 plies** với quân **Đen** (ví dụ `1. e4 c6` cho Caro-Kann), tránh gán nhầm các ván chỉ trùng nước đầu `1. e4`.
- **Ôn lỗi sai linh hoạt** (`lib/chess/mistakes.ts`, `MistakeReviewView.tsx`, `RetryMistakes.tsx`):
  - Lấy **MultiPV = 3** từ Stockfish cho thế cờ trước khi mắc lỗi.
  - Chấp nhận **mọi nước từ mức `Excellent` trở lên** (`Best`, `Brilliant`, `Great`, `Excellent` — tức $\text{drop} < 2\%$ hoặc giữ chiếu hết tương đương), loại bỏ các nước `Good` thông thường ($\text{drop} \ge 2\%$) trở xuống.
  - Nếu cả 3 nước top đều đạt `Excellent`, hệ thống hỗ trợ đánh giá thêm nước thứ 4 hợp lệ nếu người dùng chọn nước khác ngoài 3 line đầu.

---

## 6. Soi đối thủ (Opponent Scouting & Dossier)

- **File nguồn**: `lib/api/lichess.ts`, `lib/api/chesscom.ts`, `lib/chess/dossier/index.ts`, `lib/chess/dossier/report.ts`
- **Thu thập dữ liệu**:
  - Lấy lịch sử ván đấu công khai qua **Public API chính thức** của Lichess và Chess.com (tự động retry khi gặp rate-limit), đọc nước đi, Elo, kết quả, lý do kết thúc và đồng hồ từng nước (`%clk`).
- **Chấm điểm năng lực (0–100)**:
  - Đánh giá theo từng giai đoạn: **Khai cuộc** (tỷ lệ điểm theo từng biến, độ sâu vào sách), **Trung cuộc & Chiến thuật** (độ chính xác, tỷ lệ `Mistake`/`Blunder`), **Tàn cuộc** (chênh lệch tỷ lệ điểm ở ván kéo dài tới tàn cuộc so với điểm trung bình), và **Quản lý thời gian** (tốc độ đi quân, đánh vội khi thiếu giờ, tỷ lệ thua hết giờ).
- **Biểu đồ Radar Tâm lý (`Resilience`, 6 trục 0–100, có làm mềm `+4` điểm)**:
  1. **Stability**: $100 - \text{sessionSwing} \times 2.5$ — độ ổn định điểm số giữa các buổi chơi.
  2. **Tilt**: $100 - \text{tiltScore}$ — mức độ giữ tâm lý sau khi thua.
  3. **Recovery**: $50 + \text{gap} \times 2.5$ — tỷ lệ điểm ở ván ngay sau trận thua so với trung bình.
  4. **Timeouts**: $100 - \text{flag\%} \times 2$ — tỷ lệ % thua do hết giờ.
  5. **Loss streak**: $100 - \max(0, \text{maxLossStreak} - 2) \times 10$ — chuỗi thua dài nhất.
  6. **Resigns**: $100 - |\text{resign\%} - 60| \times 1.5$ — tỷ lệ % đầu hàng so với mốc cân bằng 60%.
- **Khám phá khai cuộc đối thủ**: Tích hợp trực tiếp **Engine Stockfish** và **icon phân loại nước đi** ngay trong bảng nước đi của đối thủ để nhận diện nhanh các biến đối thủ hay chơi nhưng chất lượng yếu.
