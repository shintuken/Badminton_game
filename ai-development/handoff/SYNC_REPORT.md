# Sync Report — mẫu cập nhật cuối task

**Quy định bắt buộc:** mỗi task và report ghi TARGET (một hoặc nhiều ID trong bốn target), branch + SHA, source/route, quyền, impacted/unaffected/N/A, QA từng target. Nếu người dùng không rõ target, hỏi Product Owner trước khi sửa code hoặc deploy. Không tự mở rộng qua target khác. Mọi thay đổi shared module hoặc main cần đánh giá ảnh hưởng cả Main PC và Main Mobile; deploy main là deploy chung, không được gọi là deploy riêng PC/Mobile. Production cần approval đúng candidate và scope, không tự merge Staging sang main. Chỉ PM cập nhật master state và phối hợp Agent 05. Nhánh `docs/ai-framework-v3` dùng cho hồ sơ Markdown chung, không phải nhánh game, không gắn Render; không merge vào nhánh game chỉ vì đồng bộ tài liệu.

- TARGET: PROD-PC / PROD-MOBILE / STG-PC / STG-MOBILE (chọn chính xác; thiếu thì hỏi).
- Baseline / candidate SHA, route/source, test, quyền, impact từng target.

> Phần lịch sử dưới đây được giữ để đối chiếu; quy định và mapping mới nhất ở trên có ưu tiên.

- Task ID / Run ID / Runtime ID / Agent / Reviewer:
- Baseline SHA / candidate SHA nếu có:
- Quyền đã được cấp / scope thực tế:
- Kết quả tóm tắt:
- Trao đổi liên Agent (gửi → nhận; thời điểm hoặc thứ tự; nội dung; phản hồi thật):
- Contract quyết định / bất đồng:
- File/diff/commit và bằng chứng:
- Test | Lệnh/case | Môi trường | PASS/FAIL/NOT RUN/N/A | Bằng chứng:
- Hạn chế, lỗi còn lại, rollback:
- Trạng thái đề xuất / next step / người tiếp nhận:
- Báo cáo được ghi tại: ... (nếu không ghi được: SYNC_PENDING)
- Gửi Agent 05 và PM; chỉ PM đổi backlog và lock.
