# MASTER_BACKLOG — Hàng đợi công việc Shuttle Legends

## `LOG-003-REVERT` — Hoàn tác giao cầu PA1 trên Staging (22/12/2026)
- **Target:** `STG-PC` (`develop` → `b5d35d5bf0ca3bbf84983903d97d48cd97fd7769`) · `STG-MOBILE` (`feature/mobile` → `64ea37da6b159f13a9eb50010dee8fea34b7c5cb`).
- **Backup PA1:** `backup/pre-pa1-revert-20261222-pc` (`1b21cc4`) · `backup/pre-pa1-revert-20261222-mobile` (`4f4dec5`).
- **Nội dung:** Hoàn tác về đúng `dist/` của baseline `AV-DIVE` (`f694167` / `15f4c33`), giữ nguyên hotfix audio/viewport/Diving Online. Main vẫn giữ `2f84384`.
- **Trạng thái:** `Staging QA` (chờ xác minh Render live SHA & QA thiết bị thật).

## LOG-003 — Giao cầu PA1 (22/12/2026 — Reverted)
- Thanh duyệt PA1 ban đầu, sau đó đã hoàn tác trên cả 2 nhánh Staging (`LOG-003-REVERT`). Mã PA1 được lưu ở 2 backup refs.
- [PM report](../reports/LOG-003/00_PM.md), báo cáo riêng 01/02/03/05 bên cạnh. Agent 04 không cần sửa âm thanh.


## V3.1 — TASK FRAMEWORK-031
Task nội bộ Framework; phạm vi docs/config/tool/test, không đụng source cả bốn target. PM/05 đối chiếu task nghiệp vụ trong backlog này với [state và report V3.1](../v31/). Không tự đóng task gameplay hay coi lock mới là phê duyệt code. Cài bootstrap local theo [hướng dẫn](../v31/GUIDE.md). Kiểm thử thực tế IDE Antigravity/Codex còn cần xác nhận trên máy của Thanh.


**Quy định bắt buộc:** mỗi task và report ghi TARGET (một hoặc nhiều ID trong bốn target), branch + SHA, source/route, quyền, impacted/unaffected/N/A, QA từng target. Nếu người dùng không rõ target, hỏi Product Owner trước khi sửa code hoặc deploy. Không tự mở rộng qua target khác. Mọi thay đổi shared module hoặc main cần đánh giá ảnh hưởng cả Main PC và Main Mobile; deploy main là deploy chung, không được gọi là deploy riêng PC/Mobile. Production cần approval đúng candidate và scope, không tự merge Staging sang main. Chỉ PM cập nhật master state và phối hợp Agent 05. Nhánh `docs/ai-framework-v3` dùng cho hồ sơ Markdown chung, không phải nhánh game, không gắn Render; không merge vào nhánh game chỉ vì đồng bộ tài liệu.

- TARGET: PROD-PC / PROD-MOBILE / STG-PC / STG-MOBILE (chọn chính xác; thiếu thì hỏi).
- Baseline / candidate SHA, route/source, test, quyền, impact từng target.

> Phần lịch sử dưới đây được giữ để đối chiếu; quy định và mapping mới nhất ở trên có ưu tiên.

Phiên bản: V3 • Chủ thể ghi: Agent 00 (PM) • Múi giờ báo cáo: Asia/Ho_Chi_Minh

> Đọc cập nhật mới nhất cuối file và PROJECT_STATE.md. Các mục khởi tạo/audit V2 được giữ lịch sử, không phải trạng thái hiện tại.

## 1. Quy ước

- Mã task: PM-001 / BUG-001 / LOG-001 / VIS-001 / SND-001 / DOC-001; tăng tuần tự theo nhóm, không tái sử dụng mã kể cả khi hủy. Các mã ở đây là ví dụ, chưa được cấp.
- Priority: Highest (chặn chơi/release hoặc rủi ro đặc biệt), High (tác động lớn), Medium (cải tiến thường), Low (nice-to-have). Priority do PM đề xuất và Product Owner xác nhận cùng phạm vi.
- Version mục tiêu: ghi TBD khi chưa chốt; không suy diễn version hiện tại.
- Một task có một agent chủ trì; nhiều mảng tách task phụ thuộc. Có bug chưa tái hiện thì ghi rõ “chưa xác minh”.
- File này là nguồn chuẩn của task. Agent chuyên môn không ghi trực tiếp; báo cáo trên file vai trò để PM đối chiếu. Chỉ PM ghi sau kiểm tra bản mới nhất.

## 2. Trạng thái công việc

| Trạng thái | Điều kiện chuyển |
|---|---|
| Backlog | Yêu cầu đã ghi nhận, chưa đủ brief |
| Planning | Đang làm rõ yêu cầu, phụ thuộc, acceptance criteria |
| Approved | Product Owner duyệt phạm vi; chưa có quyền sửa code nếu chưa cấp khóa |
| In Progress | Đúng agent/phiên đã nhận task chỉ đọc hoặc có khóa ghi hợp lệ nếu sửa code |
| Review | Agent bàn giao diff/commit dự kiến, test, tài liệu; PM review |
| Ready for Staging | Review đạt, phụ thuộc đủ, chờ tích hợp được phép |
| Staging QA | Ứng viên đã được tích hợp/deploy Staging xác minh |
| Ready for Release | QA đạt trên đúng candidate SHA, chờ duyệt Production |
| Released | Đã xác minh triển khai Production và smoke test |
| Blocked | Thiếu quyền, phụ thuộc, lỗi, conflict hoặc chưa có quyết định |
| Cancelled | Product Owner/PM xác lập hủy theo phạm vi được phép; giữ lịch sử |

Luồng chuẩn: Backlog → Planning → Approved → In Progress → Review → Ready for Staging → Staging QA → Ready for Release → Released. Blocked có thể phát sinh ở mọi bước trước Released. PM ghi trạng thái trước đó, lý do, điều kiện mở khóa; chỉ quay về bước phù hợp sau khi điều kiện đạt. QA fail quay lại Planning hoặc Approved (tùy thay đổi phạm vi) và phải nhận khóa mới. Không có trạng thái tự động.

Phụ thuộc phải chỉ rõ task ID và mốc đạt (ví dụ Review đạt để bắt đầu nối event; Staging QA PASS để phát hành). PM xác minh trước khi chạy. Ready for Staging không đồng nghĩa đã có quyền deploy.

## 3. Danh sách task chính thức

Phê duyệt từ Product Owner ngày 21/12/2026 chỉ cho phân tích DOC-03/04 và dry-run 6 agent. Không cấp quyền sửa code.

| ID | Tiêu đề | Agent | Priority | Trạng thái | Version | Phụ thuộc (ID + mốc) | Thứ tự | Link bằng chứng |
|---|---|---|---|---|---|---|---|---|
| LOG-001 | DOC-03 — Đối chiếu J/rollback | 02 | Medium đề xuất | Review | Không đổi game | — | 1 | [Báo cáo](../reports/AGENT_02_REPORT.md) |
| LOG-002 | DOC-04 — Diving Online parity | 02 | High đề xuất | Review | Không đổi game | — | 2 | [Báo cáo](../reports/AGENT_02_REPORT.md) |
| PM-001 | PM-TEST-001 — Dry-run 6 agent | 00 | Medium đề xuất | Review | V2 tài liệu | LOG-001/002 kết luận | 3 | [Báo cáo](../reports/AGENT_00_REPORT.md) |

## 4. Mẫu đặc tả chi tiết (copy khi tạo task)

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

## 5. Roadmap

| Version | Mục tiêu | Task ID dự kiến | QA / Release gate | Trạng thái |
|---|---|---|---|---|
| TBD | Chưa lập kế hoạch | — | Chưa xác định | Chờ review V2 |

## 6. Nhật ký thay đổi (append-only)

| Thời gian | Người ghi | Task ID | Từ → đến | Lý do / bằng chứng |
|---|---|---|---|---|
| — | — | — | — | Khởi tạo cấu trúc; chưa vận hành |

## Công việc chỉ cập nhật tài liệu quản lý

Review → Closed khi PM kiểm tra nguồn và chấp nhận bàn giao. Ghi người duyệt và phiên bản tài liệu. Không cần deploy. Tài liệu trong repo game đi theo quy trình thay đổi repo.

## 21/12/2026 · Nhật ký phiên

LOG-001/002: Approved chỉ đọc → Review. PM-001: Approved dry-run → Review. Không có lock ghi code. Không đánh dấu các đề xuất sửa code Ready for Staging. Các task T-* trong reports/fixture là dữ liệu giả, không phải hàng đợi thật.


## Cập nhật mới nhất — AV-DIVE / V3
Bản hotfix AV-DIVE đã được tích hợp và deploy Staging theo yêu cầu của Product Owner tại lượt trước. Không lấy trạng thái lịch sử Review V2 ở trên làm trạng thái hiện tại.

| ID | Hạng mục | Owner | Trạng thái | Next step |
|---|---|---|---|---|
| SND-001 | BGM overlap | 04 | Staging QA | Safari/Edge thật; lifecycle/codec |
| SND-002 | Toggle + volume | 04, review 01 | Staging QA | Range touch, BGM/SFX/voice/crowd |
| BUG-001 | Viewport giật intro | 01, review 03 | Staging QA | Đo frame/viewport trên Edge/iPhone |
| LOG-001 | Charge regression, không đổi balance | 02 | Staging QA | Test điều khiển thật |
| LOG-002 | Diving/Lunge Online parity | 02, review 03 | Staging QA | QA host/guest 2 thiết bị, recovery/reconnect |
| BUG-002 | Loading model trước khi vào trận | 01, phối hợp 03 | Backlog | Chốt model readiness/fallback, brief và scope |
| VIS-001 | Animation (lunge, ăn mừng...) | 03 | Backlog | Brief/asset, nghiệm thu, không đổi gameplay |
| VIS-002 | VFX (hố, trail, ultimate...) | 03 | Backlog | Brief và asset, scope riêng |
| V3-DRY-00 | Khởi chạy và tích hợp báo cáo | 00 | Review | Product Owner review quy trình V3 |
| V3-DRY-01 | Rà soát Bug | 01 | Review | Đã bàn giao báo cáo riêng |
| V3-DRY-02 | Rà soát Logic | 02 | Review | Đã bàn giao báo cáo riêng |
| V3-DRY-03 | Rà soát Visual | 03 | Review | Đã bàn giao báo cáo riêng |
| V3-DRY-04 | Rà soát Sound | 04 | Review | Đã bàn giao báo cáo riêng |
| V3-DRY-05 | Audit và cập nhật tài liệu V3 | 05 | Review | Đã bàn giao báo cáo riêng |

Các ID VIS-001/002 là mã PM gán vào backlog đề xuất, không phải phê duyệt triển khai. Không cấp lock. Chi tiết [Session Log](SESSION_LOG.md).
