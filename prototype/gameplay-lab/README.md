# Shuttle Legends — Gameplay Lab V2 (23/12/2026)

## Phạm vi
Nâng cấp trực tiếp từ HTML Serve Lab PA2 ngày 22/12; giữ model cơ bản, sân, camera giả lập 3D, joystick, cơ chế giao PA1/PA2 và bảng config cũ. Bản Lab độc lập; không đổi gameplay engine, asset, Main, Staging PC/Mobile hoặc cấu hình deploy. Nhánh: `prototype/gameplay-lab`.

## Cách chạy
Mở `index.html` trong trình duyệt (không phụ thuộc server). WASD/phím mũi tên hoặc joystick để đi/ngắm; giữ/thả J để giao. Khi rally, giữ/thả J (lực <36% bỏ nhỏ, còn lại phông), H drive hoặc K smash. Cú smash thấp chuyển thành drive. Di chuyển tự do lúc rally, hướng nhắm lấy từ hướng di chuyển cuối khi giữ lực. R tập lại; Đổi ô chẵn/lẻ đổi điểm giao luyện tập; Reset điểm xóa thống kê. P1 luôn giao để luyện tập, chưa mô phỏng luật đổi quyền giao đầy đủ.

## Thay đổi logic
- Bot theo điểm đón cầu khả thi, có tốc độ/tầm đánh/phản ứng cấu hình, đánh trả từ vị trí tiếp xúc thực tế.
- Rally tiếp tục khi mỗi bên đánh hợp lệ; bot/P1 hụt cầu thì bên đối diện ghi điểm; lưu rally hiện tại và kỷ lục. Đệm timing ngắn chỉ áp dụng cú cầu đang bay.
- Quỹ đạo cú rally nội suy từ độ cao tiếp xúc với biên an toàn qua lưới; chưa mô phỏng out, đánh lỗi lưới, skill, dash hay vật lý thật.
- Config realtime: tốc độ đi/ngắm, tích lực, tốc độ bot, tầm đánh hai bên, phản ứng, độ điều hướng bot, thời gian bay từng kiểu đánh, timing buffer, VFX và bật/tắt bot. Đường bay đang diễn ra giữ nguyên config lúc tạo; cú sau nhận giá trị mới. Config chỉ là giá trị thử nghiệm, reset về mặc định được.

## QA và bàn giao
`node test-gameplay-lab.cjs` chạy kiểm thử mô phỏng Node với DOM/canvas giả lập, tiến thời gian từng frame và gọi phím thật của logic. Đã pass: giao PA2 mặc định → bot trả, rally 10 cú (5 bot), score khi hụt, PA1 và bot tắt, reset, hủy charge, 4 kiểu đánh, net clearance, config realtime. JS syntax pass.
Chưa xác nhận rendering / cảm ứng trên trình duyệt thật do executable Chromium không hoạt động trong môi trường kiểm thử. Cần Thanh test feel PC/Mobile trước khi cân bằng hoặc chuyển sang game chính.
