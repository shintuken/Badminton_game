# Bản ứng viên

**Quy định bắt buộc:** mỗi task và report ghi TARGET (một hoặc nhiều ID trong bốn target), branch + SHA, source/route, quyền, impacted/unaffected/N/A, QA từng target. Nếu người dùng không rõ target, hỏi Product Owner trước khi sửa code hoặc deploy. Không tự mở rộng qua target khác. Mọi thay đổi shared module hoặc main cần đánh giá ảnh hưởng cả Main PC và Main Mobile; deploy main là deploy chung, không được gọi là deploy riêng PC/Mobile. Production cần approval đúng candidate và scope, không tự merge Staging sang main. Chỉ PM cập nhật master state và phối hợp Agent 05. Nhánh `docs/ai-framework-v3` dùng cho hồ sơ Markdown chung, không phải nhánh game, không gắn Render; không merge vào nhánh game chỉ vì đồng bộ tài liệu.

- TARGET: PROD-PC / PROD-MOBILE / STG-PC / STG-MOBILE (chọn chính xác; thiếu thì hỏi).
- Baseline / candidate SHA, route/source, test, quyền, impact từng target.

> Phần lịch sử dưới đây được giữ để đối chiếu; quy định và mapping mới nhất ở trên có ưu tiên.

 Mẫu release candidate

```md
### Version / Release ID / Candidate SHA
- Phạm vi và phê duyệt scope:
- Task ID đã bao gồm / hoãn:
- SHA baseline và SHA candidate / diff:
- Thông tin branch / build artifact:
- Changelog, tài liệu kỹ thuật, handoff:
- Phụ thuộc, conflict, tồn đọng:
- Quyền tích hợp / deploy Staging:
- Staging URL / ngày / SHA xác minh:
- Production hiện tại (SHA + URL):
- Backup/checkpoint / kế hoạch rollback đã kiểm tra:
- Trạng thái gate G0–G5:
- Phê duyệt Production (Product Owner, thời gian, SHA, phạm vi, bằng chứng):
- Kết quả Production (thời gian, SHA, smoke test, bằng chứng):
- Quyết định cuối / người chịu trách nhiệm:
```


- Agent 05 xác nhận tài liệu tại SHA và sai lệch còn mở
