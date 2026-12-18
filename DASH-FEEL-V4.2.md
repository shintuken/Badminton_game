# SHUTTLE LEGENDS — Dash Feel V4.2

## Mục tiêu
Học kỹ thuật tạo cảm giác lướt mạnh từ clip do người dùng gửi (Mẹo làm game #5, Anh Dev Đông Con), áp dụng cho game cầu lông chibi fantasy 3D. Không sao chép nhân vật/asset của clip. Dash là bước di chuyển bùng nổ, không phải teleport hay Ultimate.

## Luồng trải nghiệm
Shift + hướng → kiểm tra điều kiện → bật dáng & vòng sóng ngay chân → lướt + bóng mờ cyan + bụi/tia sàn + nét xé gió → phanh dứt khoát → hồi dáng mượt → tiếp tục điều khiển.

| Lớp | Thời điểm | Cách thể hiện trong game |
|---|---|---|
| Bật & nghiêng | 0–120 ms | Nghiêng theo vector di chuyển ~12,6°, kéo giãn ngang tối đa 19%, nén cao 14%; dùng dáng chạy/lunge đang có. |
| Chớp + vòng sóng | Ngay khi chấp nhận dash | Bóng trắng cục bộ 70 ms; vòng cyan lan 240 ms tại điểm xuất phát. Không chớp toàn màn hình. |
| Bóng mờ | Trong 120 ms | Tối đa 3 lần lấy mẫu pose (mẫu đầu là chớp hoặc cyan chế độ nhẹ), lưu cả bộ xương và vợt, fade 180 ms. |
| Bụi & tia sàn | Cất bước và hãm | 7 hạt bụi thấp, 4 vệt cắt sàn ngược hướng, tránh che cầu. |
| Nét xé gió | Khi đã di chuyển | Vệt 3D hình nêm nối theo vị trí xuất phát và vị trí thực, không vượt qua sân/hố. Fade 150 ms sau lướt. |
| Dừng gắt | Sau 120 ms | Nén ngang 13%, nảy dọc 10%, hồi theo smoothstep trong 160 ms. Không thêm thời gian khóa điều khiển. |

## Các quy tắc gameplay giữ nguyên
- Shift P1 / Shift phải P2; hướng hiện tại, hướng ngắm gần nhất hoặc hướng lưới nếu đứng yên.
- Chỉ trong rally, không khi giao cầu, pause, cinematic hoặc hết lượt. Giữ 1 lượt, hồi 2,5 s, duration 0,12 s, hệ số tốc độ 2,2 (cấu hình hiện tại nhánh develop).
- Dash vẫn hủy tích lực đang giữ. Không đổi stamina, hitbox, bot, skill, vị trí va chạm hoặc khoảng di chuyển.
- Cách hiển thị áp dụng cho cả 5 tướng; AI/local/online sử dụng chung sự kiện dash; Training có thể thử lặp lại. Online host gửi điểm xuất phát và vector để hiển thị đúng hướng.
- Hiệu ứng không phát nếu dash bị từ chối. Khi đánh cầu thì ưu tiên pose đánh; không đổi logic đánh.
- Tắt Effects sẽ tắt toàn bộ lớp VFX/biến dạng mới. Soft Flash dùng cyan thay flash trắng. Khi replay/đổi pha/trận, giải phóng vật liệu và skeleton riêng của bóng mờ.

## Balance sheet
- `dist/skill-balance.mjs` → `DASH_BALANCE`: gameplay giữ nguyên.
- `DASH_FEEL`: chỉnh lean, stretch, squash, brake*, recoverTime, flash*, ringTime, ghost*, dust*, slashTime, color.
- `dist/dash-feel.mjs`: triển khai rendering độc lập; `dist/game.mjs`: kết nối event và frame.
- Nguyên tắc: nếu chỉnh feel, ưu tiên chỉnh VFX trước khi chỉnh tốc độ/quãng đường.

## Acceptance / QA
1. Dash thành công chỉ phát một event, đúng điểm đầu và hướng; không cooldown bổ sung.
2. Dữ liệu event không đổi quãng đường và hồi lượt, biên sân và hố Kael vẫn chặn nhân vật.
3. Dash pose có bật, nghiêng, hãm, về đúng scale gốc; không ảnh hưởng hitbox.
4. Ghost chụp pose độc lập, dùng lại geometry nguồn, không làm hỏng model; dọn sau khi hết hiệu ứng.
5. Kiểm tra trực quan trong WebGL: 5 tướng, 4 hướng + chéo, dash sát biên/hố, dash rồi smash, tắt effects/soft flash, AI và PvP. Kiểm tra không có vệt kéo dài sang điểm kế tiếp.
6. Duy trì khả năng đọc cầu, ưu tiên silhouette và hiệu ứng thấp dưới hông.

## V4.2.1 — sửa lệch bóng mờ (18/12/2026)
- Video QA 9–12 giây và 15–17 giây: silhouette cyan có thể xuất hiện ở phía sân đối diện khi người chơi lướt.
- Nguyên nhân kỹ thuật: bản sao SkinnedMesh dùng bind inverse/skeleton trong hệ tọa độ không đồng nhất; chỉ kiểm tra vị trí xương không đủ để xác nhận vị trí bề mặt.
- Giải pháp: cập nhật toàn bộ world matrix và bake vị trí đỉnh đã skin của model thật sang hệ tọa độ playLayer. Bóng mờ là mesh tĩnh, không còn phụ thuộc skeleton và bind matrix; vợt giữ transform của đúng frame. Giải phóng geometry riêng khi fade kết thúc. Chỉ lấy mẫu ở các vị trí đã render khác nhau, không dự đoán đường đi.
- Regression: 5 GLB thật × 8 hướng × 2 phía sân, so sánh vị trí đỉnh bề mặt (bao gồm racket), kiểm tra ghost giữ nguyên vị trí khi model di chuyển và layer rung; kiểm tra không tạo bóng trùng khi bị chặn. Giữ nguyên DASH_BALANCE.
