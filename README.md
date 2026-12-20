# SHUTTLE LEGENDS — V4.7.0

Game cầu lông arcade fantasy trên web, Three.js/WebGL và Canvas fallback.

## Chạy local
Yêu cầu Node.js >=18. Từ thư mục repo chạy `npm start` (node server.mjs). Xem địa chỉ được in trong terminal. Server Node phục vụ dist và WebSocket cho Online Room. Chỉ để thử offline, có thể chạy `python3 -m http.server 8000 --directory dist`; cách này không hỗ trợ backend online.

## Phiên bản hiện tại
- BO3, mỗi set 8 điểm; 5 tướng Lyra, Kael, Zephyr, Titan, Volt.
- Online Room, đấu bot, local hai người chung bàn phím, luyện tập.
- H/J/K và Shift theo hướng dẫn trong game; Dash tối đa 1 lượt, hồi 2,5 giây.
- Chibi 3D, Three.js, Canvas fallback; replay, hit-stop, animation di chuyển, phòng thủ và ăn mừng riêng từng tướng.
- V4.7: phản ứng điểm 1,25 giây, thắng set/trận 4 giây, không đổi luật hay balance. Xem [changelog](V4.7-CHANGELOG.md).

## QA
Chạy `npm test` (11 script regression theo package.json). Art Review: `?art-review=1`; Celebration Review: `?celebration-review=1` (offline, không ghi âm). WebGL/FPS cần kiểm tra trên thiết bị thật. Xem [Art Review](ART-REVIEW.md).

## Balance
[dist/skill-balance.mjs](dist/skill-balance.mjs): thời gian tính bằng giây, nộ 0–100, opacity/xác suất 0–1, hệ số 1 = bình thường. Thứ tự stats: tốc độ, lực, chính xác, thủ, nộ. Lưu bản mặc định và chạy npm test khi sửa; không tự đổi assertion để che lỗi. [Skill Ideas](SKILL-IDEAS.md) là backlog, không phải đặc tả runtime.

## Triển khai
Staging: https://badminton-game-k17c.onrender.com ; branch develop. Xem [quy trình Render](docs/RENDER-DEPLOY.md). Auto Deploy cần nghiệm thu bằng commit thực tế; không merge main để cập nhật staging. Three.js license: dist/THREE-LICENSE.
