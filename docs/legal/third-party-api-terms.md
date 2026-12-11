# Quy định khi dùng API Chess.com và Lichess cho mục đích thương mại

> **Nguồn:** chủ repo tự thu thập và tổng hợp (2026-12-11). Đây là bản tóm tắt, không phải văn bản
> pháp lý và cũng không phải nguyên văn điều khoản. Trước khi thu phí, hãy đọc lại bản gốc:
> Lichess Terms of Service, Chess.com User Agreement, trang Chess.com Published-Data API và quy định
> thương hiệu của Chess.com. Phần agent tự đọc được từ nguồn công khai nằm ở cuối file và trong
> `docs/adr/0004-commercial-product.md`.

**Tóm tắt chung:** Cả Chess.com và Lichess đều cho phép dùng API cho mục đích thương mại, kể cả
công cụ dựng cây khai cuộc (*prep repertoire*) và phân tích đối thủ (*scouting*). Tuy vậy, việc dùng
không hoàn toàn tuỳ ý mà đi kèm điều kiện về kỹ thuật, bản quyền và quyền riêng tư.

---

## 1. So sánh nhanh điều khoản thương mại

*Điều khoản của các nền tảng có thể thay đổi theo thời gian. Các giới hạn dưới đây là quy định
thường áp dụng cho nhà phát triển bên thứ ba.*

| Tiêu chí | Chess.com (PubAPI) | Lichess API |
| :--- | :--- | :--- |
| **Dùng thương mại** | **Được**, nhưng có rào cản về cạnh tranh, sở hữu trí tuệ (IP) và cách thương mại hoá. | **Được** cho ứng dụng, dự án hoặc sản phẩm thương mại. |
| **Bản quyền và thương hiệu (IP)** | **Rất chặt.** Cấm sao chép màu bàn cờ, quân cờ, âm thanh, biểu tượng đánh giá nước đi, tên tính năng (*Game Review*…) hay giao diện. Cấm dùng dữ liệu để làm sản phẩm cạnh tranh trực tiếp, hoặc để huấn luyện engine, AI hay cơ sở dữ liệu cạnh tranh. | Tôn trọng bản quyền bên thứ ba và không mạo danh. Nếu dùng trực tiếp mã nguồn của Lichess thì phải theo giấy phép **GNU AGPL**. |
| **Tuyên bố liên kết** | Bắt buộc ghi rõ sản phẩm **không liên kết và không được Chess.com chứng thực**. | Không mạo danh, không giả mạo liên kết hay danh hiệu với Lichess. |
| **Giới hạn gọi API, cấm scrape** | Chỉ đọc. Gọi tuần tự, tránh gọi song song quá nhiều gây lỗi `429`. Bắt buộc gửi header `User-Agent` có thông tin liên hệ. **Cấm scrape** ngoài API công khai. | Tuân thủ giới hạn tốc độ (rate limit), ưu tiên `gzip` và streaming NDJSON, không làm quá tải hạ tầng và không lách cơ chế bảo vệ. |

---

## 2. Các ranh giới cần giữ khi làm prep repertoire và scouting

Cạnh tranh với các nền tảng bên thứ ba như **ChessAtlas** (prep repertoire) hay **ChessStalker**
(scouting) không đụng tới dịch vụ chơi cờ cốt lõi của Chess.com hay Lichess. Dù vậy, cần kiểm soát
4 nhóm rủi ro sau.

### 2.1. Ranh giới của Chess.com (nhạy cảm nhất)

- **Cấm thu thập dữ liệu hàng loạt (harvesting / database).** Điều khoản người dùng của Chess.com
  cấm thu thập có hệ thống một phần lớn dịch vụ. Cũng cấm dùng dữ liệu của họ để dựng cơ sở dữ liệu
  ván đấu hay công cụ huấn luyện AI cạnh tranh.
  - *Cách làm:* chỉ tải ván đấu **khi người dùng yêu cầu (on-demand)**, tức là khi họ nhập tên tài
    khoản cần phân tích hoặc đồng bộ ván của chính mình. Chỉ lưu cache ngắn hạn, vừa đủ để hiển thị.
    Không crawl hàng loạt dữ liệu của hàng triệu người dùng để làm kho dữ liệu riêng.
- **Quy định riêng cho browser extension.** Chess.com thường yêu cầu liên hệ trước với bộ phận
  **Business Development** của họ nếu sản phẩm thoả cả hai điều sau:
  - là tiện ích chạy đè lên giao diện web Chess.com (ví dụ hiện nút "Scout" cạnh tên đối thủ trong
    phòng chờ);
  - có thu phí.

  Web app hoặc mobile app độc lập gọi PubAPI thì không vướng quy định này.
- **Fair play (chống gian lận).** Công cụ prep hay scouting không được hiện gợi ý nước đi hoặc phân
  tích cho **ván đang diễn ra trực tiếp**. Đây là vi phạm nghiêm trọng chính sách chống gian lận của
  cả hai nền tảng.
- **Thương hiệu và tài sản trí tuệ.** Tự thiết kế bộ quân, màu bàn cờ, âm thanh và giao diện riêng.
  Ghi rõ ở chân trang (footer) rằng sản phẩm *không liên kết và không được Chess.com chứng thực*.

### 2.2. Ranh giới của Lichess

- **Giấy phép mã nguồn mở (GNU AGPL).** Gọi REST API qua HTTP không ràng buộc mã nguồn của sản phẩm.
  Tuy nhiên, nếu sao chép hoặc gộp trực tiếp mã từ repo của Lichess vào backend hay frontend thương
  mại đóng nguồn, thì toàn bộ dự án phải công khai mã nguồn theo AGPL.
- **Băng thông và rate limit.** Lichess kiểm soát chặt băng thông tải PGN hàng loạt. Cần tuân thủ
  các header giới hạn tốc độ, nén dữ liệu (`gzip`) và xử lý luồng NDJSON, thay vì gửi nhiều request
  song song.

### 2.3. Quyền riêng tư (GDPR và luật dữ liệu cá nhân)

- PGN ván đấu là dữ liệu công khai. Nhưng gộp chúng thành **hồ sơ về hành vi, thói quen và điểm yếu
  của từng người** để kinh doanh có thể chịu điều chỉnh của luật bảo vệ dữ liệu (như GDPR ở châu Âu,
  hoặc luật dữ liệu cá nhân của từng nước).
- **Khuyến nghị:** có tính năng hoặc trang **"Opt-out / Xoá dữ liệu của tôi"**. Kỳ thủ không muốn bị
  phân tích hay bị lưu hồ sơ trong cache có thể yêu cầu ẩn hoặc xoá dữ liệu ngay.

### 2.4. Bản quyền với đối thủ trực tiếp (ChessAtlas, ChessStalker)

- Ý tưởng làm cây khai cuộc hay thống kê thói quen đối thủ không được bảo hộ độc quyền.
- **Không sao chép nguyên văn** giao diện, tên các chỉ số riêng của họ (ví dụ *Stalker Score*) hay
  dữ liệu đánh giá có sẵn của họ. Mọi chỉ số và phân tích phải tự tính từ engine (như Stockfish) và
  dữ liệu gốc.

---

## 3. Đối chiếu với Chess Compass hiện tại (agent ghi, 2026-12-11)

| Điểm | Hiện trạng | Việc cần làm |
| :--- | :--- | :--- |
| Tuyên bố không liên kết | Footer có dòng "Không liên kết và không được Chess.com hay Lichess bảo trợ". | Xong. |
| Tải theo yêu cầu | Ván chỉ được tải khi người dùng đồng bộ tài khoản của mình hoặc nhập tên kỳ thủ cần phân tích. | Giữ nguyên; không thêm crawl hàng loạt. |
| `User-Agent` | Chess.com: `ChessCompass/1.0 (chess-compass; contact@chesscompass.app)`. Lichess: `ChessCompass/1.0`. | Thay email bằng địa chỉ thật mà chủ repo đọc; thêm URL trang web khi có tên miền. |
| Ván đang diễn ra | Không có tính năng phân tích ván đang chơi. | Đừng thêm. |
| Bàn cờ, quân, âm thanh | Bàn cờ dùng chessground với bảng màu riêng. | Kiểm tra nguồn và giấy phép của bộ quân và âm thanh trước khi thu phí. |
| Logo Chess.com/Lichess | Hiện cạnh tài khoản đã liên kết (`components/icons/PlatformIcons.tsx`). | Đối chiếu với quy định thương hiệu của Chess.com. |
| Bắt chước ChessAtlas | Bố cục một số trang lấy cảm hứng từ ảnh chụp ChessAtlas; code còn vài comment nhắc tên ChessAtlas. | Giữ giao diện và tên gọi riêng; không chép nguyên văn tên chỉ số hay chữ của họ. |
| Opt-out / xoá dữ liệu | Người dùng xoá được tài khoản của chính mình (Cài đặt → Xoá tài khoản). Chưa có cách để kỳ thủ *bị phân tích* yêu cầu ẩn hồ sơ. | Cần một change riêng nếu muốn làm. |
| Stockfish (GPL) | Bản WASM được phát kèm trong `public/stockfish/`. | Cung cấp mã nguồn hoặc link tới mã nguồn đúng phiên bản, kèm thông báo giấy phép. |

## 4. Agent tự đọc được từ nguồn công khai (2026-12-11)

- **Cơ sở dữ liệu Lichess** (ván, câu đố, đánh giá thế cờ), theo mã nguồn của database.lichess.org
  (`lichess-org/database`, `web/index.html.tpl`): *"released under the Creative Commons CC0 license.
  Use them for research, commercial purpose, publication, anything you like."*
- **Tài liệu API Lichess** (`lichess-org/api`, `doc/specs/lichess-api.yaml`): mọi request *"MUST
  include a `User-Agent` header with your website URL, or the name of your application, or a contact
  email"*. Chỉ gửi một request mỗi lúc; gặp lỗi 429 thì đợi một phút rồi mới thử lại.
- Các trang trên lichess.org và chess.com chặn truy cập tự động, nên các ý ở mục 1–2 chưa được agent
  kiểm chứng với bản gốc.
