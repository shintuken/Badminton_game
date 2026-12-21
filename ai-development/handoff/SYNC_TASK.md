# Sync Task — mẫu giao việc

**Quy định bắt buộc:** mỗi task và report ghi TARGET (một hoặc nhiều ID trong bốn target), branch + SHA, source/route, quyền, impacted/unaffected/N/A, QA từng target. Nếu người dùng không rõ target, hỏi Product Owner trước khi sửa code hoặc deploy. Không tự mở rộng qua target khác. Mọi thay đổi shared module hoặc main cần đánh giá ảnh hưởng cả Main PC và Main Mobile; deploy main là deploy chung, không được gọi là deploy riêng PC/Mobile. Production cần approval đúng candidate và scope, không tự merge Staging sang main. Chỉ PM cập nhật master state và phối hợp Agent 05. Nhánh `docs/ai-framework-v3` dùng cho hồ sơ Markdown chung, không phải nhánh game, không gắn Render; không merge vào nhánh game chỉ vì đồng bộ tài liệu.

- TARGET: PROD-PC / PROD-MOBILE / STG-PC / STG-MOBILE (chọn chính xác; thiếu thì hỏi).
- Baseline / candidate SHA, route/source, test, quyền, impact từng target.

> Phần lịch sử dưới đây được giữ để đối chiếu; quy định và mapping mới nhất ở trên có ưu tiên.

- Run ID / Task ID / Thời gian:
- Chủ trì / Reviewer độc lập / Agent liên quan:
- Runtime/session ID thực tế (sau ACK):
- Feedback / bằng chứng:
- Baseline SHA / branch / worktree:
- Quyền: READ_ONLY / PATCH_LOCAL / PUSH_STAGING / DEPLOY_STAGING / quyền Production riêng:
- Phạm vi file/module/event được phép; ngoài phạm vi:
- Phụ thuộc và contract cần thống nhất:
- Các tiêu chí nghiệm thu và test bắt buộc:
- Nơi ghi Sync Report / nơi lưu patch / mốc bàn giao:
- Xác nhận Agent: ACK / BLOCKED; lý do:
