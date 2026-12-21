# Báo cáo thực thi

**Quy định bắt buộc:** mỗi task và report ghi TARGET (một hoặc nhiều ID trong bốn target), branch + SHA, source/route, quyền, impacted/unaffected/N/A, QA từng target. Nếu người dùng không rõ target, hỏi Product Owner trước khi sửa code hoặc deploy. Không tự mở rộng qua target khác. Mọi thay đổi shared module hoặc main cần đánh giá ảnh hưởng cả Main PC và Main Mobile; deploy main là deploy chung, không được gọi là deploy riêng PC/Mobile. Production cần approval đúng candidate và scope, không tự merge Staging sang main. Chỉ PM cập nhật master state và phối hợp Agent 05. Nhánh `docs/ai-framework-v3` dùng cho hồ sơ Markdown chung, không phải nhánh game, không gắn Render; không merge vào nhánh game chỉ vì đồng bộ tài liệu.

- TARGET: PROD-PC / PROD-MOBILE / STG-PC / STG-MOBILE (chọn chính xác; thiếu thì hỏi).
- Baseline / candidate SHA, route/source, test, quyền, impact từng target.

> Phần lịch sử dưới đây được giữ để đối chiếu; quy định và mapping mới nhất ở trên có ưu tiên.

 Mẫu báo cáo bàn giao

```md
- Thời gian (Asia/Ho_Chi_Minh, ISO 8601):
- Task ID / phiên thực thi / agent:
- Trạng thái đề nghị: Review | Blocked
- Phạm vi được duyệt / kết quả thực tế:
- Baseline commit / branch / worktree:
- Commit ứng viên hoặc vị trí patch (nếu chưa commit):
- File đã thay đổi và lý do:
- Tài liệu Markdown đã cập nhật:
- Test: lệnh, môi trường, PASS/FAIL/NOT RUN, bằng chứng:
- PC / Mobile / regression:
- Tiêu chí nghiệm thu nào đã đạt/chưa đạt:
- Phụ thuộc, xung đột, rủi ro hoặc blocker:
- Cách rollback/checkpoint:
- Next step / đề nghị PM giải phóng khóa:
```


- Tài liệu cần Agent 05 đối chiếu và sự kiện liên mảng bị ảnh hưởng
