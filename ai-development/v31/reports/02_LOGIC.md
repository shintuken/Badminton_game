# Agent 02 — Update Logic — Báo cáo triển khai V3.1

Task: FRAMEWORK-V31-SYNC

Target: FRAMEWORK (docs/ai-framework-v3; không phải target game)

Test: PASS kiểm tra cú pháp Node và smoke test end-to-end trên repo Git bare cục bộ, không dùng GitHub/Render.

Handoff: Agent 01 kiểm thử race, stale HEAD, quyền, conflict, report và đối chiếu các ref; PM xác minh kết quả GitHub và đối chiếu backlog V3.

## Phạm vi

- Tạo `scripts/sync.mjs` (Node.js 18+ và Git), `state/LOCK.json`, `state/LOCK.md`, `state/SESSION_LOG.md` trong thư mục V3.1.
- Nguồn chuẩn đồng bộ là ref `refs/heads/docs/ai-framework-v3`. Repo game nguồn và working tree của người dùng không bị checkout hay sửa. Mỗi lệnh sử dụng Git repository tạm, fetch duy nhất nhánh docs và kiểm tra SHA của target qua ls-remote.
- Một writer/task trong toàn hệ thống; lock gồm task, owner, target, baseline SHA, permission, tham chiếu phê duyệt, thời điểm UTC, số report. Không có TTL tự hết hạn, không tự unlock khi lỗi.
- `sync-task` ghi lock; `sync-report` ghi báo cáo Markdown bất biến theo UUID, log, lock mirror và state trong cùng một commit; `--release` cùng commit đó nếu phù hợp. Mỗi commit kiểm tra index whitelist rồi push fast-forward duy nhất docs ref (không force).
- Cả MAIN PC/Mobile có nhãn khác nhau dù dùng chung ref `main`. STG-PC = `develop`; STG-MOBILE = `feature/mobile`. Luôn dùng ID chính xác.

## CLI dùng chung

```bash
node ai-development/v31/scripts/sync.mjs sync-framework --repo /path/to/repo --out /path/to/new-snapshot
node ai-development/v31/scripts/sync.mjs sync-task --repo /path/to/repo --expect DOCS_SHA --task BUG-001 --owner agent01 --target STG-PC --base TARGET_SHA --permission PATCH_LOCAL --approval "PM approved task reference"
node ai-development/v31/scripts/sync.mjs sync-report --repo /path/to/repo --expect NEW_DOCS_SHA --task BUG-001 --owner agent01 --target STG-PC --status REVIEW --report /path/to/report.md --release
```

- `--out` tùy chọn, chỉ tạo snapshot ở vị trí mới, không ghi đè; không xuất game.
- SHA là 40 ký tự hex đầy đủ, chạy sync-framework để lấy SHA mới, không sử dụng giá trị ví dụ. Sau acquire sử dụng HEAD mới trả về, không dùng HEAD trước acquire.
- Task ID chữ hoa và dấu gạch nối, owner ID chữ/số hoặc dấu gạch nối/gạch dưới.
- Permission: READ_ONLY hoặc PATCH_LOCAL; cả hai chỉ cho ghi metadata của workflow, bất kỳ chỉnh sửa source local nào phải tuân thủ phê duyệt thực tế. Không có tùy chọn push game hoặc deploy dưới mọi permission.
- Report bắt buộc có dòng `Test: PASS|FAIL|NOT RUN|N/A <bằng chứng>` và `Handoff: <nội dung>`. Status: IN_PROGRESS, REVIEW, BLOCKED, DONE. Không release IN_PROGRESS; PATCH_LOCAL DONE yêu cầu PASS; nếu target drift chỉ REVIEW/BLOCKED. `--candidate SHA` dùng nếu có commit ứng viên, chỉ là thông tin agent tự báo cáo chưa xác minh.
- Report và approval không chứa credential; có sàng lọc mẫu secret phổ biến, không thay thế kiểm toán bảo mật.

## Bằng chứng smoke test

| Ca | Kết quả trực tiếp |
| --- | --- |
| node --check sync.mjs | PASS |
| Tạo bare remote fixture và 3 ref game + docs | PASS |
| Sync Framework và snapshot ngoài source | PASS |
| Acquire TEST-01 / STG-PC / PATCH_LOCAL | PASS |
| Sync Report DONE + release, state trở về FREE | PASS |
| Source working tree sạch | PASS |
| SHA 3 game refs giữ nguyên sau hai commit docs | PASS |

SHA fixture đầu game: `4e56fb0c2d873ea0a988ab87cafa182f25557a54`; docs kết thúc: `105785d7aa198733406bd996344ed7057d53e96e`. Đây là SHA local mô phỏng, không phải GitHub thật.

## Giới hạn / điều cần PM xác minh

- Lock mang tính hợp tác, không thay thế branch protection, IAM, credential, quyền GitHub hoặc phê duyệt thực. Owner là mã tự khai; CLI không xác thực danh tính. Mô hình concurrency dựa trên branch không bị force-rewind/xóa; cần branch protection thích hợp. Không retry/reclaim tự động. Nếu push có kết quả không rõ, phải sync lại trước khi động tới lock.
- Các người dùng/agent cần Git credentials hỗ trợ truy cập remote từ repository tạm; không có quyền thì lệnh dừng. Không thực thi thông qua GIthub connector trong smoke test.
- Công cụ lấy baseline tại thời điểm kiểm tra, không khóa branch game và không thể ngăn người ngoài giao thức cập nhật game. Target drift phải được nhận biết và PM xem xét.
- V3.1 state và synced report là nguồn sự kiện mới; không tự sửa MASTER_BACKLOG.md, AGENT_LOCK.md V3 hoặc RELEASE_LOG.md cũ. PM/Documentation đối chiếu, chốt task, cập nhật backlog và bản phát hành theo dữ liệu kiểm chứng; không tự xác nhận đã release game.
- Không có runtime Codex hay Antigravity trực tiếp trong smoke test này; QA kiểm thử giao thức liên nền tảng mô phỏng bằng các owner khác nhau.
- Không thay đổi source game, không merge, không deploy, không push GitHub từ Agent 02.
