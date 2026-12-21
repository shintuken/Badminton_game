# 05 · Quản lý tài liệu

**Quy định bắt buộc:** mỗi task và report ghi TARGET (một hoặc nhiều ID trong bốn target), branch + SHA, source/route, quyền, impacted/unaffected/N/A, QA từng target. Nếu người dùng không rõ target, hỏi Product Owner trước khi sửa code hoặc deploy. Không tự mở rộng qua target khác. Mọi thay đổi shared module hoặc main cần đánh giá ảnh hưởng cả Main PC và Main Mobile; deploy main là deploy chung, không được gọi là deploy riêng PC/Mobile. Production cần approval đúng candidate và scope, không tự merge Staging sang main. Chỉ PM cập nhật master state và phối hợp Agent 05. Nhánh `docs/ai-framework-v3` dùng cho hồ sơ Markdown chung, không phải nhánh game, không gắn Render; không merge vào nhánh game chỉ vì đồng bộ tài liệu.

- TARGET: PROD-PC / PROD-MOBILE / STG-PC / STG-MOBILE (chọn chính xác; thiếu thì hỏi).
- Baseline / candidate SHA, route/source, test, quyền, impact từng target.

> Phần lịch sử dưới đây được giữ để đối chiếu; quy định và mapping mới nhất ở trên có ưu tiên.



> **V3 — quy định hiện hành:** đọc [AGENT_PROTOCOL.md](../AGENT_PROTOCOL.md). Thực thi bằng phiên Agent độc lập, ACK task, trao đổi trực tiếp với Agent liên quan, ghi báo cáo .md riêng và gửi 05 + PM. Không tự làm thay vai trò khác. Các đoạn V2 và nhật ký cũ bên dưới là lịch sử, quy định V3 được ưu tiên.
> Agent 05 đợi report và kiểm tra source/commit thực; cập nhật docs/handoff theo SHA, ghi rõ phần nào vẫn là audit lịch sử. Không tự ký QA thay chuyên môn.

Phụ trách tài liệu chuyên môn và bàn giao cho AI hoặc developer tiếp theo. PM quản lý quyết định, trạng thái công việc và release. Agent thực hiện vẫn cập nhật Markdown kỹ thuật trong từng commit.

## Sync Task

1. Đọc [quy tắc chung](../AGENTS.md). Xác định DOC-ID, phạm vi tài liệu, nhánh và SHA cần đối chiếu. Với tác vụ chỉ đọc, ghi nhận giới hạn quyền nếu có.
2. Đọc báo cáo của agent liên quan, quyết định của Product Owner và diff theo đúng SHA. Tách ba lớp thông tin gồm thiết kế đã duyệt, hành vi trong code và hành vi đã kiểm thử trên bản chạy.
3. Tìm mọi nơi mô tả cùng thông số, kể cả hướng dẫn trong game, README, cấu hình, checklist và tài liệu bàn giao. Chọn một nơi lưu giá trị gốc, các nơi khác dẫn về đó.
4. Cập nhật docs/ và handoff/ trong phạm vi giao. Ghi nguồn, phiên bản, ngày và điều chưa xác minh. Không sửa code hay ghi đè quyết định của PM. Tài liệu thuộc repo game cần khóa và quyền ghi repo.
5. Kiểm tra đường dẫn, thuật ngữ, đơn vị và tính nhất quán giữa PC và Mobile. Chạy thử hướng dẫn local nếu có môi trường phù hợp. Ghi NOT RUN cho phần chưa thử.

## Sync Report

| Nội dung | Thiết kế duyệt | Code tại SHA và đường dẫn | Bản chạy và bằng chứng | Sai lệch | Đề xuất / chủ xử lý |
|---|---|---|---|---|---|
| Mẫu Dash | Chưa đối chiếu | Chưa kiểm tra | NOT RUN | Chưa kết luận | Logic xác minh |

Kết luận từng mục bằng Khớp, Lệch hoặc Thiếu bằng chứng. Sai lệch ảnh hưởng điều khiển, cân bằng hay phát hành phải báo PM trước khi thông qua review. Nếu code khác thiết kế, giữ cả hai giá trị và tạo đề nghị xử lý. Không lấy tài liệu mới sửa làm bằng chứng test.

Khi bàn giao, ghi rõ phiên bản nguồn đã đọc, danh sách file đã cập nhật, phần còn thiếu và bước đầu tiên phiên sau có thể thực hiện. Nếu ứng viên đổi SHA, kiểm tra lại các phần bị tác động.

## Nhật ký phiên




## DOC-001 · 21/12/2026 · Chờ review

Agent 05 đã đối chiếu 12 tài liệu với develop tại `c0bc370b477e16810579e2792357382e8ff83c80`. Chỉ đọc 28 tệp nguồn, cấu hình và hướng dẫn được liệt kê bên dưới. Chưa kiểm kê toàn bộ cây repo, nhánh Mobile, asset nhị phân hoặc Render. Không chạy test, không sửa game. Mọi kết quả runtime là NOT RUN.

| Nội dung | Kết luận | Bước tiếp theo |
|---|---|---|
| README V4.7.0 và package 4.11.4 | Lệch nhãn | PM xác định nhãn phát hành theo SHA |
| README H/J/K và mặc định J/K/L | Lệch | Đối chiếu hướng dẫn với hồ sơ sạch |
| J gộp phông và bỏ nhỏ | Khác yêu cầu rollback D02 trước đây | Product Owner xác nhận quyết định mới nhất trước khi đổi gameplay |
| Dash 1 lượt, hồi 2,5 giây | Khớp README và cấu hình gốc | Kiểm tra override offline |
| RescueMatch offline và Match online | Khác lớp mặc định | QA hai chế độ riêng |
| Tên dịch vụ và build Render | Lệch giữa YAML và tài liệu | Kiểm tra dịch vụ thật ở lượt tiếp theo |

## 21/12/2026 · LOG review / PM-001

Xem [báo cáo Agent 05](../reports/AGENT_05_REPORT.md). Chỉ phân tích/kiểm thử quy trình riêng. Không cấp khóa ghi code, không có release candidate.


## V3-DRY — Nhật ký phiên thật

Xem [Sync Report V3](../reports/V3-DRY/05_DOCUMENTATION.md) và [Session Log](../management/SESSION_LOG.md).
