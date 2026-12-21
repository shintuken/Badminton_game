# Quyết định sản phẩm và quy trình

**Quy định bắt buộc:** mỗi task và report ghi TARGET (một hoặc nhiều ID trong bốn target), branch + SHA, source/route, quyền, impacted/unaffected/N/A, QA từng target. Nếu người dùng không rõ target, hỏi Product Owner trước khi sửa code hoặc deploy. Không tự mở rộng qua target khác. Mọi thay đổi shared module hoặc main cần đánh giá ảnh hưởng cả Main PC và Main Mobile; deploy main là deploy chung, không được gọi là deploy riêng PC/Mobile. Production cần approval đúng candidate và scope, không tự merge Staging sang main. Chỉ PM cập nhật master state và phối hợp Agent 05. Nhánh `docs/ai-framework-v3` dùng cho hồ sơ Markdown chung, không phải nhánh game, không gắn Render; không merge vào nhánh game chỉ vì đồng bộ tài liệu.

- TARGET: PROD-PC / PROD-MOBILE / STG-PC / STG-MOBILE (chọn chính xác; thiếu thì hỏi).
- Baseline / candidate SHA, route/source, test, quyền, impact từng target.

> Phần lịch sử dưới đây được giữ để đối chiếu; quy định và mapping mới nhất ở trên có ưu tiên.


PM ghi theo thứ tự thời gian. Nguồn dưới đây là trao đổi với Product Owner, chưa kiểm tra trạng thái code.

| Mã | Quyết định | Lý do và điều kiện xem lại |
|---|---|---|
| D01 | Duyệt Chibi 3D Fantasy | Giữ đồng nhất nhân vật và hiệu ứng |
| D02 | Đã yêu cầu rollback gộp bỏ nhỏ và phông theo lực | Nhiều cầu out hoặc không qua lưới. Cần đề xuất mới trước khi thử lại |
| D03 | Tạm hoãn gộp URL PC/Mobile | Chờ Product Owner xác nhận công việc hiện tại đã hoàn tất và cho phép triển khai |
| D04 | Product Owner duyệt Production | Gắn phê duyệt với bản ứng viên cụ thể |
| D05 | Đồng ý V2 ngày 21/12/2026 | Tách Documentation và hỗ trợ bàn giao nhiều công cụ AI |

Khi đổi quyết định, thêm dòng mới dẫn mã cũ, ngày, chủ thể, lý do và bằng chứng. Giữ lịch sử.

## Bổ sung bằng chứng · 21/12/2026

D02 được giữ nguyên như quyết định lịch sử. Báo cáo [LOG-001](../reports/AGENT_02_REPORT.md) ghi changelog V4.9.2/V4.10.2/V4.10.3 mô tả cơ chế J gộp có chủ đích sau đó. Chưa có xác nhận thay đổi trạng thái D02 từ Product Owner. Không sử dụng D02 để tự rollback code hiện tại; chờ review.


## Quyết định V3 — 21/12/2026
Product Owner yêu cầu mỗi Agent chuyên môn xử lý độc lập, trao đổi trực tiếp, ghi hồ sơ Markdown sau từng task; PM điều phối/tích hợp, không làm thay. Áp dụng [AGENT_PROTOCOL](../AGENT_PROTOCOL.md). Default một writer/code checkout; không hứa các chat hoặc nền tảng tự đồng bộ. Chưa chọn kho trạng thái chung, chưa cài orchestration ngoài phiên. Không thay đổi game trong lượt này.
