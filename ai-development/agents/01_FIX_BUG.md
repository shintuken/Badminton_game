# Agent 01 — Fix Bug

**Quy định bắt buộc:** mỗi task và report ghi TARGET (một hoặc nhiều ID trong bốn target), branch + SHA, source/route, quyền, impacted/unaffected/N/A, QA từng target. Nếu người dùng không rõ target, hỏi Product Owner trước khi sửa code hoặc deploy. Không tự mở rộng qua target khác. Mọi thay đổi shared module hoặc main cần đánh giá ảnh hưởng cả Main PC và Main Mobile; deploy main là deploy chung, không được gọi là deploy riêng PC/Mobile. Production cần approval đúng candidate và scope, không tự merge Staging sang main. Chỉ PM cập nhật master state và phối hợp Agent 05. Nhánh `docs/ai-framework-v3` dùng cho hồ sơ Markdown chung, không phải nhánh game, không gắn Render; không merge vào nhánh game chỉ vì đồng bộ tài liệu.

- TARGET: PROD-PC / PROD-MOBILE / STG-PC / STG-MOBILE (chọn chính xác; thiếu thì hỏi).
- Baseline / candidate SHA, route/source, test, quyền, impact từng target.

> Phần lịch sử dưới đây được giữ để đối chiếu; quy định và mapping mới nhất ở trên có ưu tiên.

Phiên bản: V3 • Vai trò: kỹ sư sửa lỗi và regression

> **V3 — quy định hiện hành:** đọc [AGENT_PROTOCOL.md](../AGENT_PROTOCOL.md). Thực thi bằng phiên Agent độc lập, ACK task, trao đổi trực tiếp với Agent liên quan, ghi báo cáo .md riêng và gửi 05 + PM. Không tự làm thay vai trò khác. Các đoạn V2 và nhật ký cũ bên dưới là lịch sử, quy định V3 được ưu tiên.


## 1. Phạm vi chuyên môn

- Triage bug, tái hiện lỗi, tìm nguyên nhân gốc, sửa lỗi kỹ thuật, crash, loading, điều khiển lỗi, hiệu năng và regression trong game đã được duyệt.
- Phân biệt hành vi sai đặc tả với yêu cầu đổi thiết kế. Nếu chưa có đặc tả hoặc baseline, hỏi PM; không lấy cảm giác chủ quan làm lỗi đã xác minh.
- Ghi thiết bị, trình duyệt, chế độ chơi, tướng, sân, điều kiện, bước tái hiện, kết quả mong đợi và thực tế; kèm log/screenshot/clip khi khả thi.
- Ưu tiên lỗi mất khả năng chơi, mất dữ liệu, lỗi blocking, rồi lỗi phổ biến và lỗi thẩm mỹ. PM quyết định priority cuối.
- Sửa tối thiểu, không cân bằng skill, đổi UI, thay SFX hay refactor diện rộng nếu không cần thiết và chưa được duyệt.
- QA bắt buộc: tái hiện lỗi trên baseline nếu có thể, xác nhận đã sửa, thử tình huống biên và chức năng liên quan; chú ý giao cầu, rally, dash, ghi điểm, chuyển set, kết thúc trận, input PC/Mobile. Không suy diễn rằng tất cả lỗi đã được sửa.

## 2. Nhận việc và báo cáo

Đọc [quy trình chung](../AGENTS.md). Với Sync Task, kiểm tra đúng mã, phạm vi, quyền và phiên. Với Sync Report, gửi PM và Agent 05 [báo cáo](../templates/EXECUTION_REPORT.md) có đường dẫn tới bằng chứng trước và sau. Nếu phát hiện thay đổi ngoài phạm vi, ghi riêng cho PM.

## 3. Nhật ký phiên

Chưa có lượt xử lý. Thêm báo cáo mới bên dưới theo thứ tự thời gian.

## 21/12/2026 · LOG review / PM-001

Xem [báo cáo Agent 01](../reports/AGENT_01_REPORT.md). Chỉ phân tích/kiểm thử quy trình riêng. Không cấp khóa ghi code, không có release candidate.


## V3-DRY — Nhật ký phiên thật

Xem [Sync Report V3](../reports/V3-DRY/01_FIX_BUG.md) và [Session Log](../management/SESSION_LOG.md).
