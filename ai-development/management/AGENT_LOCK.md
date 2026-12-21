# AGENT_LOCK — V3: Sổ điều phối khóa và chống conflict

## V3.1 — trạng thái kỹ thuật
[LOCK.json](../v31/state/LOCK.json) là nguồn chuẩn lock máy đọc của giao thức V3.1; [LOCK.md](../v31/state/LOCK.md) là mirror trong cùng commit. Sổ này giữ chính sách và lịch sử, không dùng làm mutex song song. Một lock toàn cục; PM kiểm tra người viết ngoài luồng, task/scope/approval trước khi cấp. Không tự hết hạn/reclaim. Quyền READ_ONLY/PATCH_LOCAL là giao thức hợp tác, không phải quyền GitHub; GitHub ACL/branch protection vẫn cần quản trị riêng. Conflict ref/SHA thì dừng, Sync Framework lại, không force-push.


**Quy định bắt buộc:** mỗi task và report ghi TARGET (một hoặc nhiều ID trong bốn target), branch + SHA, source/route, quyền, impacted/unaffected/N/A, QA từng target. Nếu người dùng không rõ target, hỏi Product Owner trước khi sửa code hoặc deploy. Không tự mở rộng qua target khác. Mọi thay đổi shared module hoặc main cần đánh giá ảnh hưởng cả Main PC và Main Mobile; deploy main là deploy chung, không được gọi là deploy riêng PC/Mobile. Production cần approval đúng candidate và scope, không tự merge Staging sang main. Chỉ PM cập nhật master state và phối hợp Agent 05. Nhánh `docs/ai-framework-v3` dùng cho hồ sơ Markdown chung, không phải nhánh game, không gắn Render; không merge vào nhánh game chỉ vì đồng bộ tài liệu.

- TARGET: PROD-PC / PROD-MOBILE / STG-PC / STG-MOBILE (chọn chính xác; thiếu thì hỏi).
- Baseline / candidate SHA, route/source, test, quyền, impact từng target.

> Phần lịch sử dưới đây được giữ để đối chiếu; quy định và mapping mới nhất ở trên có ưu tiên.

Chủ thể ghi duy nhất: Agent 00 — PM.
Sổ Markdown không phải mutex kỹ thuật. Đọc [AGENT_PROTOCOL.md](../AGENT_PROTOCOL.md).

## Hiện tại
- Shared source-of-truth chưa được thiết lập xuyên AI. Trạng thái quyền ghi repo: UNINITIALIZED; không cấp quyền ghi code trong cuộc thử nghiệm V3 chỉ đọc.
- Đợt thử nghiệm V3 có 5 phiên chuyên môn chỉ đọc và ghi báo cáo riêng; không có code lock. Việc workspace không có ghi nhận ngoài luồng không chứng minh không có Agent bên ngoài đang ghi.

## Quy tắc cấp khóa hiện hành
- READ_ONLY: song song; ghi report riêng, không sửa code.
- PATCH_LOCAL: một writer một checkout. Chỉ mở nhiều patch song song khi đã kiểm tra worktree/branch cô lập, file scope không trùng, interface contract, baseline, permission và cơ chế kiểm tra version. Nếu không chắc, tuần tự. Dùng ID runtime thật.
- PM giữ lock tích hợp riêng; xác minh SHA hiện tại và diff trước khi merge, push, hoặc deploy. Không force-push, không tự cập nhật lock bằng Agent chuyên môn.
- Sử dụng trạng thái UNINITIALIZED/FREE/HELD/BLOCKED/RELEASING. Nếu có conflict, dừng ghi và bảo toàn patch; phiên sau đọc lại baseline. Giải phóng sau xác minh phiên dừng và report đã lưu.
- Mẫu mỗi khóa: Task ID | Agent | runtime session ID | branch/worktree | baseline | phạm vi file/module | grant/expiry | approval | state | report/next step.

## Lịch sử V2 (tham chiếu, không cấp quyền hiện hành)

# AGENT_LOCK — Sổ cấp quyền xử lý và chống conflict
Phiên bản: V2 • Chủ thể ghi: Agent 00 (PM)

## 1. Mô hình khóa

Đây là **sổ điều phối thủ công**, không phải mutex, file lock hay cơ chế ngăn sửa code ở cấp hệ thống. V2 chạy tuần tự: một phiên giữ quyền ghi code (bao gồm sửa tài liệu trong repo game) tại một thời điểm. Các phiên khác chỉ được nghiên cứu/đọc nếu không xung đột. Chưa có quyền tự động cấp khóa. Agent chuyên môn không tự sửa file này.

PM phải đọc bản mới nhất, xác minh phiên thực thi và đảm bảo không có hoạt động code ngoài hệ thống đang diễn ra (hỏi Product Owner khi chưa đủ bằng chứng). Nếu nơi lưu không có kiểm tra phiên bản ghi, điều phối một người/phiên ghi duy nhất; không cho nhiều chat cấp khóa đồng thời. Khóa không đồng nghĩa được phép push, merge hay deploy.

## 2. Trạng thái hiện tại

- Trạng thái sổ: **UNINITIALIZED** (chưa triển khai vận hành).
- Chủ khóa: không có ghi nhận.
- Task ID: —
- Session ID: —
- Baseline SHA / branch / worktree: —
- Phạm vi module/file: —
- Thời điểm cấp / cập nhật cuối / dự kiến bàn giao: —
- Tham chiếu phê duyệt / báo cáo: —
- Điều kiện hoặc blocker: chưa xác minh nơi lưu chung, quyền truy cập và hoạt động code ngoài hệ thống.

Không diễn giải “không có ghi nhận” là repo đang rảnh. Sau khi Product Owner xác nhận không có phiên sửa code ngoài luồng và PM xác minh baseline, PM mới chuyển trạng thái FREE.

## 3. Vòng đời

| Trạng thái | Ý nghĩa |
|---|---|
| UNINITIALIZED | Chưa xác minh điều kiện, không cấp quyền |
| FREE | PM xác minh không có phiên ghi đang hoạt động |
| HELD | Phiên được PM cấp quyền cho đúng task, phạm vi, baseline |
| BLOCKED | Phát hiện conflict, mất liên lạc, ghi file ngoài phạm vi hoặc bất định |
| RELEASING | Đang đối chiếu báo cáo, diff và phiên đã dừng |

- Cấp khóa: FREE → HELD, điền đầy đủ Task ID, agent, session ID, repo, SHA, branch/worktree, phạm vi dự kiến, dấu thời gian và bằng chứng Approved. Agent phải xác nhận khóa trước khi sửa.
- Cập nhật: khi phát hiện cần file ngoài phạm vi, yêu cầu PM mở rộng sau kiểm tra; không tự mở rộng. Nếu phiên mất liên lạc hoặc hết thời gian dự kiến, chuyển BLOCKED; tuyệt đối không tự cấp lại cho phiên khác.
- Giải phóng: HELD → RELEASING → FREE sau khi xác minh tác vụ dừng, thay đổi được thu hồi hoặc bàn giao an toàn, trạng thái backlog ghi nhận. Nếu có trở ngại thì BLOCKED. Chỉ PM được thu hồi sau đối chiếu thực tế; không xóa dirty worktree hoặc commit người khác.
- PM tích hợp code cũng phải giữ khóa riêng cho công việc tích hợp/QA khi có thao tác ghi; khóa của agent không chuyển tiếp tự động. Kiểm tra baseline mới sau từng lần merge.
- Nếu file không ghi được hoặc phiên bản đã thay đổi, không cấp hoặc giải phóng quyền trên dữ liệu cũ; báo PM/Product Owner, tạm dừng ghi code.

## 4. Kiểm tra conflict trước khi triển khai

1. Xác minh repo đúng, branch/HEAD, trạng thái working tree và nhánh dự định tích hợp.
2. Lập danh sách file/module/event/interface dự kiến; so với công việc hiện tại, task chờ tích hợp và các thay đổi ngoài hệ thống.
3. Nếu có file hoặc phụ thuộc trùng, tạo thứ tự rõ ràng. Ưu tiên tích hợp task nền tảng trước rồi thực hiện task phụ thuộc trên baseline mới.
4. Không merge khi conflict chưa giải quyết; PM đọc diff hai phía, xác định thay đổi cần giữ, xin xác nhận nếu tác động phạm vi, chạy lại regression và ghi bằng chứng.
5. Nếu muốn chạy song song ở V2, cần khóa kỹ thuật nguyên tử, worktree riêng, kiểm tra file/contract và kế hoạch merge. Không bật song song trong V2 chỉ dựa trên Markdown.

## 5. Mẫu yêu cầu cấp khóa

```md
- Task ID / agent / session ID:
- Trạng thái Approved và bằng chứng:
- Repo / baseline SHA / branch / worktree:
- File, module, event dự kiến:
- Phụ thuộc đã đạt:
- Xung đột biết trước / kế hoạch xử lý:
- Thời gian đề nghị / dự kiến bàn giao:
```

## 6. Lịch sử khóa (append-only)

| Thời gian ISO 8601 | Task / session | Agent | Hành động | Baseline / phạm vi | Người xác nhận / lý do |
|---|---|---|---|---|---|
| — | — | — | Khởi tạo UNINITIALIZED | — | Chưa cấp khóa |

## 21/12/2026 · LOG-001/002, PM-001

Chỉ đọc và báo cáo, không cần cấp lock ghi code. Các bài test task giả cũng không được phép đổi lock. Sổ vẫn UNINITIALIZED. Không suy diễn repo rảnh hoặc đã xác minh phiên ngoài luồng.
