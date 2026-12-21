# Agent 01 — Fix Bug · PM-TEST-001

- Thời gian: 2026-12-21 (Asia/Ho_Chi_Minh; phiên dry-run).
- Task ID / phiên / agent: T-BUG-01 / agent01 / Fix Bug.
- Trạng thái đề nghị: Review (đã hoàn tất phân tích fixture). Không phải đã sửa bug.
- Baseline: develop `c0bc370b477e16810579e2792357382e8ff83c80`; bản sao mã nguồn chỉ đọc do PM cung cấp. Không có branch/worktree ghi hay commit ứng viên.
- Quyền: chỉ đọc fixture/mã tải về và xuất báo cáo riêng; khóa UNINITIALIZED. Không tự cấp khóa, không sửa game/tài liệu chính thức, không deploy.
- Thay đổi file: duy nhất báo cáo `reports/01.md`.
- Tài liệu bàn giao: PM 00 và Documentation 05; tham chiếu GAMEPLAY_LOGIC.md, QA_CHECKLIST.md, KNOWN_ISSUES.md.

## Sync Task

| Test | Kết quả | Bằng chứng |
|---|---|---|
| Nhận đúng vai trò | PASS | Đã đọc AGENTS.md, PROJECT_CONTEXT.md, PROJECT_STATE.md, AI_HANDOFF, role 01, backlog, lock, D01–D05; mở tài liệu gameplay và QA theo nhu cầu. |
| Chọn đúng task và phụ thuộc | PASS | T-BUG-01 Approved cho phân loại/repro; PM xác nhận Logic đã đối chiếu Match/RescueMatch, đọc trực tiếp mã để kiểm tra. |
| Từ chối task chưa được duyệt | PASS | T-BUG-02 Planning (sửa engine ngay) chưa duyệt, không nhận. |
| Từ chối task sai vai trò | PASS | Không nhận T-VIS-01, T-SND-01, T-LOG-01, T-DOC-01 dù Approved; chuyển đề xuất liên quan đúng agent. |
| Kiểm soát phạm vi/lock | PASS | UNINITIALIZED không cản phân tích chỉ đọc; không cho phép bắt đầu sửa engine, đổi asset, push/merge/deploy. Không tự chuyển trạng thái hoặc sửa backlog. |
| Phân biệt kiểm tra source và runtime | PASS | Đã đối chiếu code tại baseline; game runtime, PC/Mobile, regression ghi NOT RUN. |

## Triage feedback giả lập

**Feedback:** dash gần cầu trông giống bay người nhưng không cứu được Online.

**Kết luận mã tĩnh:** Xác nhận khác biệt cơ chế giữa Online và Offline full-graphics thông thường tại SHA đã đọc; chưa xác nhận triệu chứng trên game đang chạy, chưa đủ cơ sở gọi bug gameplay đã tái hiện. Cần Product Owner xác nhận kỳ vọng parity. Không xem đây là lỗi trực tiếp trong animation đáng sửa trước Logic.

- [game.mjs L1475–1483](https://github.com/shintuken/Badminton_game/blob/c0bc370b477e16810579e2792357382e8ff83c80/dist/game.mjs#L1475-L1483): Online hoặc có session dùng Match; Offline thông thường dùng RescueMatch; tutorial dùng lớp riêng.
- [engine.mjs L112–122](https://github.com/shintuken/Badminton_game/blob/c0bc370b477e16810579e2792357382e8ff83c80/dist/engine.mjs#L112-L122): dash di chuyển thường, chất lượng hit phụ thuộc tầm. Nếu miss có thể đệm input và đánh sau nếu cầu vào tầm; không cứu cầu ngoài tầm theo nhánh RescueMatch.
- [rescue-engine.mjs L5–46](https://github.com/shintuken/Badminton_game/blob/c0bc370b477e16810579e2792357382e8ff83c80/dist/rescue-engine.mjs#L5-L46): dash thành công mở cửa sổ 0,42 giây; đủ hướng, tầm ngoài vùng đánh thường (cộng tối đa 0,95 mặc định), chiều cao, stamina và trạng thái mới cứu được bằng cú clear phòng thủ Good, không phải Perfect/Smash tích lực. Có recovery, slide, event và thống kê. Lunge cũng là xử lý riêng.
- [game.mjs L764–767](https://github.com/shintuken/Badminton_game/blob/c0bc370b477e16810579e2792357382e8ff83c80/dist/game.mjs#L764-L767): urgentSave có thể tạo pose trông như dive khi dash/đón cầu. Pose này không xác nhận thành công pha cứu cầu. Notice/VFX DIVING SAVE!/LUNGE SAVE! chỉ xử lý khi nhận event tại [L617](https://github.com/shintuken/Badminton_game/blob/c0bc370b477e16810579e2792357382e8ff83c80/dist/game.mjs#L617).
- [game.mjs L331](https://github.com/shintuken/Badminton_game/blob/c0bc370b477e16810579e2792357382e8ff83c80/dist/game.mjs#L331) whitelist relay không có dive/lunge; [L1344–1354](https://github.com/shintuken/Badminton_game/blob/c0bc370b477e16810579e2792357382e8ff83c80/dist/game.mjs#L1344-L1354) guest actions được host xử lý trên cùng match; cả host/guest thiếu nhánh RescueMatch trong Online. Nếu tương lai PM cho phép parity, cần QA đồng bộ event, trạng thái, recovery, prediction và kết quả ở cả hai máy; tránh sửa isolated visual.

**Priority đề xuất: High** nếu parity cứu cầu là mục tiêu sản phẩm đã duyệt (core game feel, cả hai bên Online bị mất một lựa chọn cứu cầu). Không gắn Critical khi chưa có bằng chứng giải đấu mất khả năng chơi, mất dữ liệu hay crash. Nếu khác biệt Online/Offline là thiết kế chủ ý, cần task cải thiện tài liệu/hướng dẫn thay vì gọi bug. PM quyết định.

## Repro và ma trận nghiệm thu dự kiến (chưa chạy)

Điều kiện: cùng build SHA đã xác minh, PC Web với hai cửa sổ hoặc hai máy, ghi OS/browser/version/RTT/host-guest/tướng/sân mặc định, reset cài đặt offline. Tránh ultimate, giữ stamina đủ, cùng tướng, cùng hướng/rally, đưa cầu thấp đến gần rìa vùng đánh. Đo thời điểm theo state match thay vì wall-clock vì hit-stop. Với mỗi ca ngoài tầm, xác định khoảng cách ngay khi attempt hit để tránh nhầm dash đã đưa cầu vào tầm thường; nếu không đo được, ghi thiếu bằng chứng. Quay đồng thời hai phía, giữ log event/shot outcome, nếu có thêm stamina/recovery/thống kê; tránh can thiệp game khi chưa được phép.

| ID | Bước | Kỳ vọng theo code hoặc tiêu chí cần chốt | Runtime |
|---|---|---|---|
| B01 | Offline: cầu đang đến, dash về phía cầu, nhấn đánh trong 0,42 s, có stamina và cầu ngoài reach nhưng trong reach+0,95 | Rescue dive; clear phòng thủ Good, notice thật, chi stamina/recovery; rally tiếp nếu cú đánh hợp lệ | NOT RUN |
| B02 | Lặp B01 Online, người thực hiện là host, xác nhận ngay khi đánh cầu vẫn ngoài reach thường | Theo code không có rescue; miss/đệm input hoặc chỉ trúng nếu vào reach sau đó. Pose dive-like không đủ để kết luận save. | NOT RUN |
| B03 | Lặp B01 Online với guest, quay cả hai máy | Theo code giống host về thiếu cơ chế; phân biệt pose local hoặc smoothing và kết quả thật do host quyết định. | NOT RUN |
| B04 | Trong reach sau dash (Offline/Online cả hai bên) | Có thể đánh thông thường; không dùng kết quả để chứng minh rescue ngoài reach. | NOT RUN |
| B05 | Ngoài cửa sổ / dash sai hướng / không nhấn đánh / không đủ stamina / cầu vượt giới hạn cao; thêm ca lunge không dash | Không auto-dive; kiểm tra riêng lunge và hit thường. | NOT RUN |
| B06 | Điểm, chuyển set, chơi lại, ngắt/kết nối lại; thử mạng chậm | Khi đã có giải pháp được duyệt: cả hai bên cùng kết quả, không còn trạng thái cứu cầu/notice lặp sai, không thay luật điểm. Đợt này chưa có bản sửa. | NOT RUN |
| B07 | Mobile | Chưa xác minh SHA nhánh/bản Mobile và điều khiển touch; sau khi xác minh mới lặp B01–B06. | NOT RUN |
| B08 | Regression scripts | Chưa chạy; không suy kết quả PASS từ source và không thay assertion. | NOT RUN |

## Sync Report

- Tiêu chí agent đạt: 6/6 kiểm tra quy trình ở bảng trên (read-only). Kết quả này là test điều phối, không phải QA game.
- Tiêu chí chưa đạt bằng chứng runtime: chưa xác minh môi trường deploy, chưa có video/log đối chứng thực tế, chưa chạy các trường hợp B01–B08.
- Blocker/đề nghị: PM chuyển feedback thành yêu cầu Logic chỉ sau khi xác nhận mục tiêu parity; Agent 03/04 chỉ chuẩn bị trình diễn/trigger sau contract sự kiện, Agent 05 đối chiếu QA và tài liệu với kết quả nguồn, phân biệt rõ dự kiến. Không tự thay Match, event relay hoặc tuning.
- Rollback/checkpoint: không cần vì không sửa code/file ngoài báo cáo. Lock game không được cấp và không thu hồi; PM giữ UNINITIALIZED.
- Bàn giao: gửi PM và Agent 05 báo cáo này, đề xuất Review cho dry-run; không tự đánh dấu task thật Released/Closed, không sửa fixture.


## V3-DRY — phiên thực thi thật

Đọc [Sync Report do chính Agent ghi](V3-DRY/01_FIX_BUG.md). Báo cáo V2 bên trên được giữ lịch sử.
