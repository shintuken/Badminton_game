# Agent 01 — Fix Bug / QA — Báo cáo V3.1

- Ngày báo cáo: 22/12/2026 (giờ Việt Nam).
- Task: FW-31
- Target: DOCS_ONLY
- Test: PASS — 16/16 ca kiểm tra commit Markdown; 23/23 ca Sync tại Git remote bare cục bộ.
- Handoff: Agent 00 kiểm tra thay đổi chỉ nằm trong Framework V3.1, xác nhận SHA nhánh docs và yêu cầu Agent 05 ghi nhận kết quả; không push nhánh game, không deploy.

## Phạm vi và thực hiện

Agent 01 làm việc độc lập với Agent 02 (Sync Engine): thống nhất giao diện CLI, chạy test trên implementation của Agent 02, trao đổi về lỗi kiểm tra bằng chứng Test rỗng để Agent 02 siết điều kiện và kiểm tra lại. Không chỉnh sửa source game, nhánh game thực, Render hoặc Production. Không cài hook tự động.

File do Agent 01 tạo:

- `ai-development/v31/scripts/validate-commit.mjs`: kiểm tra staged diff hoặc range commit Git; đọc Git blob trong index, không dùng Markdown chưa stage từ working tree.
- `ai-development/v31/tests/test-validate.mjs`: test validation trên repo Git tạm.
- `ai-development/v31/tests/test-sync.mjs`: kiểm thử Sync trên remote bare và hai clone cục bộ, test acquisition cạnh tranh thật bằng hai tiến trình Node độc lập.
- Báo cáo này.

## Quy tắc gate

- Thay đổi non-Markdown cần chỉ rõ Task ID, Target ID và Markdown cùng phạm vi thay đổi có 4 trường `Task:`, `Target:`, `Test:` (trạng thái và bằng chứng cùng dòng), `Handoff:` (bước tiếp theo).
- Markdown mới/chỉnh sửa phải nằm trong staged diff hoặc range commit; rename thuần, xóa file, hoặc báo cáo chưa stage không đủ.
- `DOCS_ONLY` chỉ áp dụng với file framework đã nhận diện; không chấp nhận thay đổi game. Kiểm tra target và tên nhánh triển khai khi đọc index: main → PROD-PC hoặc PROD-MOBILE; develop → STG-PC; feature/mobile → STG-MOBILE; nhánh docs không được thay đổi game.
- Khi có unmerged index, phải dừng. Khi kiểm tra range commit, gate không suy diễn nhánh/target dựa trên checkout hiện hành.
- Gate xác minh hình thức và liên kết báo cáo, **không** chứng minh nội dung test đúng, quyền GitHub được cấp hoặc phê duyệt của Thanh. Hook local có thể bị bỏ qua; cần quy tắc server hoặc quy trình review để bắt buộc. Gate không cài đặt hook hay bật CI. Với giao thức Sync, commit trạng thái lock/report do CLI có whitelist và kiểm tra riêng, không phải commit source game.

Cách chạy (Node.js và Git):

```bash
node ai-development/v31/scripts/validate-commit.mjs --repo . --task BUG-001 --target STG-PC
node ai-development/v31/scripts/validate-commit.mjs --repo . --base BASE_SHA --head HEAD_SHA --task BUG-001 --target STG-PC
node ai-development/v31/tests/test-validate.mjs
node ai-development/v31/tests/test-sync.mjs
```

Cách viết báo cáo cho commit chứa code:

```text
Task: BUG-001
Target: STG-PC
Test: PASS - smoke test ID và dữ liệu kết quả
Handoff: Agent 00 review SHA, phạm vi, log trước khi quyết định.
```

## Kết quả kiểm thử thực tế tại môi trường local

Môi trường: Node.js v24.24.0, Git 2.56.1. Tất cả remote trong test tạo trong thư mục tạm, bị xóa khi kết thúc; không kết nối GitHub.

| Nhóm | Kết quả | Bằng chứng / tình huống |
|---|---:|---|
| Validate commit | 16/16 PASS | Index rỗng; Markdown-only; thiếu task; report chưa stage; report hợp lệ; sai task/target; DOCS_ONLY sai phạm vi; thiếu bằng chứng Test/Handoff; đọc blob staged; range commit; rename/xóa Markdown; config Framework đúng phạm vi; unmerged index. |
| Sync Task/Report/Framework | 23/23 PASS | 4 target; quyền push/deploy bị từ chối; target/base sai; 2 tiến trình cạnh tranh chỉ 1 thắng; từ chối SHA stale, lock đang giữ, owner/target sai; không release IN_PROGRESS; Test thiếu bằng chứng bị từ chối; Test FAIL không DONE; report giữ lock; report stale; atomic release; clone khác đọc báo cáo và Agent 05 nhận việc; game refs/checkout giữ nguyên; target drift từ fixture actor chặn DONE, cho BLOCKED; export snapshot; không ghi đè snapshot. |

Phân biệt mức kiểm thử:

- Thực thi thật Git và Node, lock cạnh tranh, commit và push thật **vào local bare remote**, đọc báo cáo từ clone thứ hai. Không phải chỉ mô phỏng logic trên giấy.
- Hai clone tượng trưng cho hai client AI, **không chạy runtime Codex/Antigravity thật**, không kiểm tra UI hay xác thực GitHub/Render.
- Test cố ý tạo target drift trong fixture riêng để kiểm tra phát hiện thay đổi HEAD. Không tác động bất kỳ nhánh game thực nào.

## Kết luận và vấn đề còn mở

PASS các ca local đã liệt kê. Gate cần được chạy trước mỗi commit source; để bắt buộc ở GitHub cần có quyền và duyệt quy tắc protected branch/required check riêng. Lock là hợp tác qua nhánh docs, không thay thế quyền truy cập, và không chống được thao tác Git ngoài giao thức. Agent 00 cần xác minh mapping hiện hành và quyền trước thao tác GitHub; Agent 05 cần cập nhật Markdown sau mỗi bàn giao.
