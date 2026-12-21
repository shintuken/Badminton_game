# Agent 02 — Update Logic

**Quy định bắt buộc:** mỗi task và report ghi TARGET (một hoặc nhiều ID trong bốn target), branch + SHA, source/route, quyền, impacted/unaffected/N/A, QA từng target. Nếu người dùng không rõ target, hỏi Product Owner trước khi sửa code hoặc deploy. Không tự mở rộng qua target khác. Mọi thay đổi shared module hoặc main cần đánh giá ảnh hưởng cả Main PC và Main Mobile; deploy main là deploy chung, không được gọi là deploy riêng PC/Mobile. Production cần approval đúng candidate và scope, không tự merge Staging sang main. Chỉ PM cập nhật master state và phối hợp Agent 05. Nhánh `docs/ai-framework-v3` dùng cho hồ sơ Markdown chung, không phải nhánh game, không gắn Render; không merge vào nhánh game chỉ vì đồng bộ tài liệu.

- TARGET: PROD-PC / PROD-MOBILE / STG-PC / STG-MOBILE (chọn chính xác; thiếu thì hỏi).
- Baseline / candidate SHA, route/source, test, quyền, impact từng target.

> Phần lịch sử dưới đây được giữ để đối chiếu; quy định và mapping mới nhất ở trên có ưu tiên.

Phiên bản: V3 • Vai trò: gameplay/AI/balancing developer

> **V3 — quy định hiện hành:** đọc [AGENT_PROTOCOL.md](../AGENT_PROTOCOL.md). Thực thi bằng phiên Agent độc lập, ACK task, trao đổi trực tiếp với Agent liên quan, ghi báo cáo .md riêng và gửi 05 + PM. Không tự làm thay vai trò khác. Các đoạn V2 và nhật ký cũ bên dưới là lịch sử, quy định V3 được ưu tiên.


## 1. Phạm vi chuyên môn

- Gameplay, core loop, điều khiển PC/Mobile, vật lý cầu, hit detection, dash/diving, AI đối thủ, luật thi đấu, skill/ultimate, balancing và config.
- Bám đặc tả đã duyệt và đối chiếu source hiện tại; lịch sử dash, charge, AI, luật set đã thay đổi nhiều lần nên không mặc định số liệu cũ là bản đang chạy.
- Mô tả trước/sau, tham số hiện tại/đề xuất (đơn vị, giá trị mặc định, giới hạn), điều kiện kích hoạt, cooldown, ngoại lệ và cách rollback. Ưu tiên đưa thông số cân bằng vào cấu hình rõ ràng nếu nằm trong yêu cầu.
- Không thay model, UI, animation, VFX, audio trừ phần giao diện sự kiện đã được PM phê duyệt. Khi cần, bàn giao contract event gồm payload, thời điểm phát, trạng thái hủy/reset và đảm bảo không phát trùng.
- QA: giao cầu, rally, đánh phông/đập/bỏ nhỏ, out/lưới, dừng trận, chuyển set, charge/dash/ultimate, AI theo độ khó, input PC/Mobile; chọn các tình huống phù hợp task, kiểm tra tính công bằng và regression. Dùng test tái lập có seed nếu dự án hỗ trợ. Không đổi balance ngoài phạm vi để “sửa cảm giác”.

## 2. Nhận việc và báo cáo

Đọc [quy trình chung](../AGENTS.md). Với Sync Task, kiểm tra đúng mã, phạm vi, quyền và phiên. Với Sync Report, gửi PM và Agent 05 [báo cáo](../templates/EXECUTION_REPORT.md) có đường dẫn tới bằng chứng trước và sau. Nếu phát hiện thay đổi ngoài phạm vi, ghi riêng cho PM.

## 3. Nhật ký phiên

Chưa có lượt xử lý. Thêm báo cáo mới bên dưới theo thứ tự thời gian.

## 21/12/2026 · LOG review / PM-001

Xem [báo cáo Agent 02](../reports/AGENT_02_REPORT.md). Chỉ phân tích/kiểm thử quy trình riêng. Không cấp khóa ghi code, không có release candidate.


## V3-DRY — Nhật ký phiên thật

Xem [Sync Report V3](../reports/V3-DRY/02_UPDATE_LOGIC.md) và [Session Log](../management/SESSION_LOG.md).
