# Agent 02 — Luật giao cầu chéo PA1

Task: LOG-003
Target: STG-PC và STG-MOBILE
Test: PASS — Node trên hai engine cục bộ với bộ test của Agent 01. Ma trận độc lập 1.200 cú giao gồm 3 chiều rộng sân, 2 người giao, điểm 0–7, 5 góc và 5 mức lực.
Handoff: PM kiểm tra tích hợp client và tutorial, đặc biệt thả nút Mobile, đổi chiều Online, phản hồi hướng và bỏ khóa khi cầu rời vợt.

- Chỉ sửa dist/engine.mjs của develop và feature/mobile. Không ghi GitHub, không triển khai, không thay đổi Main PC hoặc Main Mobile.
- Khi bắt đầu điểm, đặt hai nhân vật vào giữa hai ô chéo theo điểm của người giao. Vị trí tính theo vạch sân đơn đã nhân tỷ lệ hiển thị, người nhận có khoảng đệm 0,27 đơn vị ở bốn cạnh. Người giao chỉ ngắm ngang, hướng trung tính về giữa ô.
- Giữ nút đánh 4 hoặc 5, thả để giao. Đầy lực sau 0,8 giây, điểm rơi cách vạch ít nhất 0,34 đơn vị, tăng độ sâu, độ cao và thời gian bay theo lực. Cú đánh trả dùng lại cơ chế rally cũ.
- AI dùng tỷ lệ ngắn, trung bình, sâu theo ba mức đã duyệt. Bot khó có thể lặp hướng của cú giao ăn điểm trực tiếp trước đó. Các cài đặt tập trung ở serveRules, enabled dùng để tắt logic PA1. Hoàn tác toàn bộ giao diện và hướng dẫn cần hoàn tác đồng bộ các file liên quan.
- Đã trao đổi với Agent 03 về biên ô, API và hiển thị, với Agent 01 về kiểm thử hai chiều, với PM về tutorial. Bài tập dựng sẵn giữ cách di chuyển riêng, PA1 chỉ áp dụng ở bài giao trong trạng thái sẵn sàng và trong trận thật.
- Chưa xác minh trực tiếp cảm giác điều khiển, tutorial đầy đủ, thiết bị hay mạng thực. Không tự suy từ kết quả test engine sang kết quả trên thiết bị.
