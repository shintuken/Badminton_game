# Agent 01 — QA giao cầu PA1 · 22/12/2026

Task: LOG-003
Target: STG-PC và STG-MOBILE, kiểm tra độc lập tại workspace
Test: PASS — Node.js v24.24.0 chạy trực tiếp hai engine đã vá. Bản cũ dừng đúng tại kiểm tra vị trí 0–0.
Handoff: PM tích hợp test và chạy lại với phiên bản cuối. Cần xác minh điều khiển thực trên Safari, Edge và hai thiết bị Online.

- STG-PC dùng develop tại f694167254690dbf826916d3123c4b4a48750e38. STG-MOBILE dùng feature/mobile tại 15f4c3347ae006c3b1c70a4831d291cf4849c501. Không sửa Main PC, Main Mobile hoặc thực hiện thao tác ghi từ xa.
- Lệnh tái lập từ thư mục chứa dist và tệp test là `node test-serve.mjs`. Có thể truyền đường dẫn một hoặc nhiều engine vào sau tên script.
- Mỗi bản đạt 48 tình huống di chuyển, 2.160 cú giao theo vị trí, lực, hướng, tướng và độ rộng sân, 48 tình huống bot và tập tự do, 8 lần thay đổi điểm hoặc set. Kiểm tra thêm tạm dừng, trả cầu sau khi giao cho cả hai bên.
- Người giao luôn đứng yên. Người nhận di chuyển được theo cả hai trục, bị giới hạn trong ô chéo, được thoát khỏi ô khi giao xong. Kiểm tra khóa dash, kỹ năng, Ultimate trước khi giao, điểm rơi khớp hướng ngắm, tăng độ sâu theo lực, lực tối đa sau 0,8 giây, độ cao khi qua lưới, chẵn lẻ theo người giao.
- Agent 02 xác nhận hệ tọa độ và API. Agent 03 tiếp nhận đề nghị cập nhật hướng trung tính khi thả phím và ẩn thông tin hướng ngắm của đối thủ trong snapshot.
- Không chạy trực tiếp thiết bị, giao diện, mạng thực, hiệu ứng Diving, toàn bộ hồi quy kỹ năng hoặc Render. Các kết quả trên thuộc kiểm thử engine cục bộ.
