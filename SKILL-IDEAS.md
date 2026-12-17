# Skill Ideas & Design Backlog — SHUTTLE LEGENDS

> **Trạng thái:** Ghi chú ý tưởng để chuẩn bị trước (**chưa implement vào code**).

---

## 1. Ultimate: Hào Quang Toả Sáng (Flash / Blind)

### Ý tưởng cốt lõi
- Dạng **bom flash** làm chói mắt đối thủ trong thời gian ngắn, khiến đối thủ tạm thời mất tầm nhìn và khó đoán hướng/điểm rơi của quả cầu.

### Đề xuất Balance & Trải nghiệm
- **Thời gian hiệu lực đề xuất:** Tổng **0,75s – 0,9s**, chia thành 2 pha để vừa tạo áp lực vừa không gây ức chế:
  - **Pha chói đỉnh (peak blind):** `0,35s – 0,45s` (che phủ mạnh vùng sân / đường bay cầu).
  - **Pha mờ dần (fade-out):** `0,35s – 0,45s` (tầm nhìn hồi phục mượt, đủ để người chơi phản xạ ở nửa sau quỹ đạo cầu).
- **Thời điểm kích hoạt:** Nổ flash ngay khi đánh trả (sau cut-in ultimate, nếu bật), lúc cầu vừa rời vợt và bắt đầu bay sang sân đối thủ.
- **Tốc độ cầu đi kèm:** Giữ ở mức trung bình–nhanh (`duration ~ 0,95s – 1,05s`), **không** quá nhanh như smash của Kael, để đối thủ vẫn có cơ hội đọc lại cầu khi flash tan (skill mang tính *mind-game*, không phải *guaranteed point*).
- **Xử lý theo chế độ chơi:**
  - **PvP (2 người chung màn hình):** Không nên trắng xóa toàn màn hình (sẽ làm chói luôn người tung chiêu!). Nên áp dụng hiệu ứng **mù cục bộ**: che phủ nửa sân/khung nhìn phía đối thủ + ẩn tạm vòng điểm rơi vàng (`landing`) và quỹ đạo cầu trong `0,45s` đầu, hoặc phủ màng sáng mờ hình cầu/vignette quanh nửa sân đối thủ.
  - **vs AI:** AI bị áp dụng debuff `blind` (`0,5s – 0,7s`): trễ phản ứng (`aiDelay` tăng thêm) và sai số đọc điểm rơi (`readX`, `readZ`) tăng mạnh trong pha đánh đó.
- **Accessibility (An toàn thị giác):**
  - Không dùng màn hình trắng 100% chớp gắt; ưu tiên **ánh sáng vàng-trắng ấm / hào quang loang mờ (warm golden bloom + blur)** và có tùy chọn **"Giảm chớp sáng (Dark/Soft Flash)"** trong Settings (chuyển thành màn sương tối/ánh sáng dịu che đường cầu nhưng vẫn giữ nguyên tác dụng gameplay).

### Gợi ý phân bổ tướng
- **Tướng mới (Khuyến nghị):** Một tướng hệ **Quang / Ánh Sáng (Solaris / Lumina)** — phong cách thần quang / idol sân khấu, bộ kỹ năng xoay quanh kiểm soát tầm nhìn & tốc độ.

---

## 2. Ultimate: Phân Thân Chi Thuật (Mirage / Split Shuttle)

### Ý tưởng cốt lõi
- Khi tung Ultimate, quả cầu tách ra làm **2 hướng bay khác nhau**:
  - **1 cầu thật:** Hiển thị rõ ràng **100%** (hình ảnh, bóng đổ, trail đầy đủ).
  - **1 cầu giả (phân thân):** Hiển thị **mờ nhẹ hơn** (ví dụ opacity `~65% – 75%`, hoặc màu hơi lệch sắc tố/hologram nhẹ) và bay về hướng đối lập.
- **Mục tiêu:** Đánh vào phản xạ nhanh của đối thủ trong tích tắc — nếu mất tập trung sẽ chạy nhầm sang hướng cầu giả.

### Đề xuất Balance & Cơ chế
- **Độ mờ của cầu giả:**
  - Nếu mờ quá (`< 50%`) → người chơi quen sẽ phân biệt ngay lập tức, chiêu bị yếu.
  - Nếu giống hệt (`95%+`) → trở thành trò đoán may rủi 50/50 gây ức chế.
  - **Mức hợp lý:** Opacity **`72% – 80%`** kèm hiệu ứng rung/nhiễu nhẹ (shimmer) và **cả hai đều có vòng điểm rơi trên sân** (vòng của cầu giả nhạt hơn một chút). Khi cầu đi qua `~75%` quãng đường (hoặc ngay khi đối thủ đánh trúng cầu thật / cầu giả chạm đất), cầu giả tan biến thành hạt sáng.
- **Góc tách hướng:** Hai điểm rơi cách nhau tối thiểu `2.2 – 3.5` đơn vị theo trục ngang (`x`) hoặc chéo sâu/nông (`z`) để buộc đối thủ phải chọn hướng di chuyển.
- **vs AI:** AI có xác suất bị lừa (ví dụ Easy `55%`, Normal `35%`, Hard `18%`) chạy về phía cầu giả trong `0,35s – 0,5s` đầu rồi mới quay đầu đuổi cầu thật.

### Gợi ý phân bổ tướng
- **Lựa chọn A — Nâng cấp trực tiếp cho Volt (`Lôi Ảnh Huyễn Cầu`):** Hiện tại trong `game.mjs`, Volt **đã có sẵn mesh `ghost`** (bóng ảo đi kèm cầu ultimate). Có thể nâng cấp cơ chế này thành **Phân Thân Chi Thuật** hoàn chỉnh (tách 2 hướng độc lập + 2 vòng điểm rơi, cầu giả mờ hơn nhẹ).
- **Lựa chọn B — Tướng mới hệ Ảnh / Ninja (Kage / Mirage):** Nếu muốn giữ Volt thuần về **cầu cong lôi điện**, có thể tạo tướng mới chuyên ảo ảnh với chiêu Phân Thân Chi Thuật.
