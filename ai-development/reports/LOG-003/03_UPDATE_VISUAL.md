# Agent 03 — Update Visual · LOG-003
Task: LOG-003
Target: STG-PC / STG-MOBILE
Test: PASS — node --check trên hai game.mjs. Chạy 24 trường hợp mỗi nhánh với engine thật, hàm HUD/overlay/snapshot/release trích trực tiếp từ client và đối tượng hiển thị giả lập. QA WebGL, hai máy Online và thiết bị cảm ứng thực chưa chạy.
Handoff: PM đối chiếu commit và QA trên thiết bị. Kiểm tra vị trí vạch, thanh lực và góc nhìn khách ở cả hai lượt giao.

- Phiên serve_visual làm việc độc lập trên dist/game.mjs từ develop f694167 và feature/mobile 15f4c33. Không chỉnh Main PC hay Main Mobile, không push/deploy.
- Trao đổi Agent 02 để dùng cùng serveBox và serveTarget cho vùng nhận và điểm rơi. Kiểm tra với QA việc thả nút khi joystick/phím trở về giữa. Phối hợp PM về bài hướng dẫn.
- Thay khung di chuyển cũ bằng vùng nhận xanh mờ. Người giao thấy điểm rơi khi chơi một mình hoặc Online. Chế độ chung màn hình ẩn điểm rơi nhưng thanh lực vẫn hiện cho người giao.
- Thanh lực cong đổi màu theo lực. Hướng được đọc lại ngay khi thả phím/nút, kể cả hướng trung tính. Người nhận có thể di chuyển trong ô nhận theo giới hạn engine.
- Snapshot gửi từ host ẩn hướng và lực chưa giao của host. Host vẫn xử lý input của khách theo mô hình hiện hành. Không coi đây là chống gian lận cấp máy chủ.
- Không thay luật pha cầu sau giao hay asset. Nếu cần rollback, hoàn nguyên thay đổi client cùng engine và tutorial của cùng bản phát hành.
