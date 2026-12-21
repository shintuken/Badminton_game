# Mẫu đặc tả chi tiết (copy khi tạo task)

**Quy định bắt buộc:** mỗi task và report ghi TARGET (một hoặc nhiều ID trong bốn target), branch + SHA, source/route, quyền, impacted/unaffected/N/A, QA từng target. Nếu người dùng không rõ target, hỏi Product Owner trước khi sửa code hoặc deploy. Không tự mở rộng qua target khác. Mọi thay đổi shared module hoặc main cần đánh giá ảnh hưởng cả Main PC và Main Mobile; deploy main là deploy chung, không được gọi là deploy riêng PC/Mobile. Production cần approval đúng candidate và scope, không tự merge Staging sang main. Chỉ PM cập nhật master state và phối hợp Agent 05. Nhánh `docs/ai-framework-v3` dùng cho hồ sơ Markdown chung, không phải nhánh game, không gắn Render; không merge vào nhánh game chỉ vì đồng bộ tài liệu.

- TARGET: PROD-PC / PROD-MOBILE / STG-PC / STG-MOBILE (chọn chính xác; thiếu thì hỏi).
- Baseline / candidate SHA, route/source, test, quyền, impact từng target.

> Phần lịch sử dưới đây được giữ để đối chiếu; quy định và mapping mới nhất ở trên có ưu tiên.


```md
### TASK_ID — Tiêu đề
- Nguồn feedback / ngày / bằng chứng:
- Mô tả hiện trạng; đã/chưa xác minh:
- Mục tiêu và kết quả mong đợi:
- Agent chủ trì / priority / version / thứ tự:
- Phạm vi trong / ngoài:
- Phụ thuộc (ID + mốc cần đạt), contract nếu liên mảng:
- Baseline thực tế / module và file dự kiến (TBD nếu chưa biết):
- Tiêu chí nghiệm thu (liệt kê rõ):
- Test PC / Mobile / regression:
- Hạn chế / rủi ro / rollback:
- Trạng thái:
- Phê duyệt (ai, thời gian, phạm vi, bằng chứng):
- Phiên / khóa / branch / commit (khi có):
- Kết quả test / link báo cáo agent:
- Blocker / next step:
```
