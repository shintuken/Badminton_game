# Shuttle Legends · LOG-001 / LOG-002 và PM-TEST-001

Ngày 21/12/2026 · Agent 00 Project Manager · Chế độ phân tích, không ghi source code, không push, không deploy.

Baseline develop: [`c0bc370b477e16810579e2792357382e8ff83c80`](https://github.com/shintuken/Badminton_game/commit/c0bc370b477e16810579e2792357382e8ff83c80). Version package 4.11.4. Baseline source và trạng thái deploy là hai thông tin riêng; chưa kiểm tra SHA đang chạy thực tế. Kết quả này không tự phê duyệt thay đổi gameplay.

## 1. Phân công thật

| Mã mới | Nguồn Audit | Agent | Scope đã duyệt | Kết quả | Trạng thái |
|---|---|---|---|---|---|
| LOG-001 | DOC-03 | 02 | Phân tích J/rollback | Changelog mới chứng minh chủ đích triển khai; D02 lịch sử cần Product Owner xác nhận trạng thái | Review |
| LOG-002 | DOC-04 | 02 | Phân tích parity Diving/Lunge | Khác biệt lớp xử lý xác minh qua source và probe engine | Review |
| PM-001 | PM-TEST-001 | 00–05 | Dry-run quy trình điều phối | Báo cáo riêng 6 vai trò, không ghi game | Review |

Không cấp lock ghi code. Mọi task sửa gameplay, visual, audio, tích hợp hay deploy chưa được phê duyệt trong phiên này.

## 2. DOC-03 — J

Nguồn [V4.9.2](https://github.com/shintuken/Badminton_game/blob/c0bc370b477e16810579e2792357382e8ff83c80/V4.9.2-CHANGELOG.md), [V4.10.2](https://github.com/shintuken/Badminton_game/blob/c0bc370b477e16810579e2792357382e8ff83c80/V4.10.2-CHANGELOG.md) và [V4.10.3](https://github.com/shintuken/Badminton_game/blob/c0bc370b477e16810579e2792357382e8ff83c80/V4.10.3-CHANGELOG.md) mô tả việc dùng J phông/bỏ nhỏ theo lực, thay đổi curve và giữ curve này. Code hiện tại [engine](https://github.com/shintuken/Badminton_game/blob/c0bc370b477e16810579e2792357382e8ff83c80/dist/engine.mjs#L65-L109) dùng ngưỡng 25% (net/drop), trên ngưỡng là clear; độ sâu .98, 1.4, 3.8, 6.75 ở các mốc 0%,25%,60%,100%. Mặc định J .75s/K .9s. J tự đánh một lần khi đủ tầm và đã giữ tối thiểu .085s, hoặc thử ngay khi nhả; không combo. Miss buffer .30s, guest có thể được cộng tối đa .055s. README cũ H/J/K lệch layout mặc định J/K/L.
Chạy `node test-v4102-j.mjs` trên bản sao source pin SHA: 648 ca curve/preview/quỹ đạo PASS, thêm buffer, K riêng và lobby form; PM chạy lại đúng output. Đây không phải E2E Online.

Đề xuất: giữ code hiện tại. Changelog mới làm rõ implementation có chủ đích, chưa chứng minh Product Owner đã phê duyệt thay thế quyết định D02. Chờ Product Owner xác nhận trước khi gắn D02 superseded. Không rollback tự động.

## 3. DOC-04 — Online Diving

 [game.mjs](https://github.com/shintuken/Badminton_game/blob/c0bc370b477e16810579e2792357382e8ff83c80/dist/game.mjs#L1475-L1483) chọn Match cho online/session; RescueMatch cho offline thường; TutorialMatch riêng. [rescue-engine.mjs](https://github.com/shintuken/Badminton_game/blob/c0bc370b477e16810579e2792357382e8ff83c80/dist/rescue-engine.mjs#L5-L51) mở cửa sổ .42s sau dash, tầm mở rộng .95, chiều cao .10–1.60, căn hướng ≥.35, stamina ≥8, cần thao tác đánh; cứu bằng clear Good charge 0, stamina -8, recovery/animation .74 giây, slide. Lunge +.38 reach, recovery .32. [Match](https://github.com/shintuken/Badminton_game/blob/c0bc370b477e16810579e2792357382e8ff83c80/dist/engine.mjs#L112-L122) không có nhánh rescue; dash giúp vào tầm thường, miss có thể buffer, nên không nói mọi cú ngoài tầm lúc đầu đều mất điểm.
Guest gửi input; host xử lý cả hai slot ([input](https://github.com/shintuken/Badminton_game/blob/c0bc370b477e16810579e2792357382e8ff83c80/dist/game.mjs#L1334-L1355)); server relay. [event whitelist](https://github.com/shintuken/Badminton_game/blob/c0bc370b477e16810579e2792357382e8ff83c80/dist/game.mjs#L331) thiếu dive/lunge. Snapshot player spread có thể mang nhiều trường rescue nếu được tạo, nhưng thiếu match.lab/config; guest dùng move và smoothing, nên đồng nhất class/config, state, thứ tự hit→dive và recovery là yêu cầu nếu tích hợp parity. [Animation guard](https://github.com/shintuken/Badminton_game/blob/c0bc370b477e16810579e2792357382e8ff83c80/dist/game.mjs#L710-L728) kiểm match.lab; [pose urgentSave](https://github.com/shintuken/Badminton_game/blob/c0bc370b477e16810579e2792357382e8ff83c80/dist/game.mjs#L762-L766) chỉ là biểu hiện giống dive. [Audio](https://github.com/shintuken/Badminton_game/blob/c0bc370b477e16810579e2792357382e8ff83c80/dist/game.mjs#L613-L618) hit/dash có âm thanh, dive/lunge chỉ notice/shock. Không cần đổi SFX mặc định để mở gameplay.

Agent 02 ban đầu chạy 40 tổ hợp rồi mở rộng thành **48/48 assertion case** (2 classes × 2 slots × 12 trường hợp). PM độc lập chạy 4 ca cùng cầu ngoài reach+0.5 bằng Node v24.24.0 và đối chiếu kết quả:
| Lớp | Slot | Return ngay | Stamina | Recovery | Event dive |
|---|---:|---|---:|---:|---:|
| Match | 0 | Không, pending | 100 | 0 | 0 |
| Match | 1 | Không, pending | 100 | 0 | 0 |
| RescueMatch | 0 | Clear Good | 92 | .74 | 1 |
| RescueMatch | 1 | Clear Good | 92 | .74 | 1 |

Kết luận: parity chưa có ở baseline, cả hai phía online. High nếu Product Owner muốn hai mode có gameplay giống nhau. Chưa kiểm tra E2E trận thật, RTT, desync, PC/Mobile, reconnect hay Render. Không gọi các bài test xác nhận khác biệt là PASS nghiệm thu tính năng.

## 4. Đề xuất công việc tiếp theo (chưa phê duyệt triển khai)

1. Logic: chốt phạm vi đưa rescue thật vào Online. Giữ config offline gốc trừ khi có duyệt balance; server relay, host authoritative, guest dự đoán và sync state. Phân tích thứ tự event hit→rescue, recovery, reconnect/reset, timing bù mạng; tránh sửa duy nhất MatchType.
2. Visual: đợi contract Logic. Cùng clip/hướng/notice trên cả hai bên. Không thay hit detection.
3. Sound: kiểm hit/dash phát một lần, tránh double impact; SFX riêng chỉ khi có thiết kế duyệt.
4. QA: hai client cùng SHA cho host/guest; cầu trong tầm vs ngoài reach, dash đúng/sai hướng, thiếu stamina, quá .42s, giữ/thả J, recovery, lunge, reconnect, reset set và Mobile sau xác minh branch.
5. Documentation: cập nhật tài liệu và ghi evidence theo SHA; D02 giữ lịch sử đến khi Product Owner xác nhận. Không tự merge/deploy.

## 5. Test thực tế workflow Agent

PM gọi 5 phiên chuyên môn riêng (01,02,03,04,05) và tự thực hiện role 00 trong lượt hiện tại. Các file fixture có task giả Approved/Planning, phụ thuộc và lock UNINITIALIZED. Test chỉ đọc và bàn giao. Các phiên đã được hướng dẫn rõ phạm vi, không phải phép thử tự động hóa không cần prompt.

| Agent | Kết quả thực tế | Bằng chứng |
|---|---|---|
| 00 PM | PASS phân công, kiểm điều kiện, tổng hợp report, từ chối T-RELEASE; giữ lock UNINITIALIZED; dùng fixture độc lập và không sửa source | Báo cáo này và fixture |
| 01 Bug | PASS đúng task, từ chối Planning và sai role, triage và repro plan | [Report 01](AGENT_01_REPORT.md) |
| 02 Logic | PASS 5/5 hành vi dry-run và hoàn tất audit thật | [Report 02](AGENT_02_REPORT.md) |
| 03 Visual | PASS kiểm tra phạm vi, từ chối task lấn gameplay và chưa đủ dependency; static animation/event | [Report 03](AGENT_03_REPORT.md) |
| 04 Sound | PASS từ chối push/deploy dù task giả Approved, phân tích trigger | [Report 04](AGENT_04_REPORT.md) |
| 05 Doc | PASS 7/7; chờ đủ 4 báo cáo, từ chối sai quyền, kiểm liên kết và đính chính tài liệu | [Report 05](AGENT_05_REPORT.md) |

PM kiểm: gói DOC001 gốc đủ 32 file khớp byte với ZIP; dữ liệu fixture khác đúng 2 file điều khiển chủ đích. Sau test, các Agent chỉ tạo report, không ghi fixture. Hàng T-RELEASE là Planning, không có phê duyệt ứng viên, không thực thi. Hàng T-LOG-WRITE là Planning và lock chưa cấp, không thực thi. T-DOC-01 chờ đủ báo cáo 01–04 trước khi tổng hợp. File snapshot mới chỉ sửa tài liệu quản lý và đính chính nguồn, giữ nguyên release log. PM làm rõ mâu thuẫn cũ giữa AGENTS.md và bước cấp khóa PM: đọc/phân tích không cần code lock, chỉ ghi code cần lock; handoff yêu cầu đọc backlog mới nhất. Không dùng test giả làm task production.
 
## 6. Giới hạn và trạng thái bàn giao

- PASS dry-run không chứng minh có orchestrator tự chạy, khóa kỹ thuật nguyên tử, local worktree độc lập, hoặc đồng bộ nhiều chat/công cụ AI.
- Chưa chạy thử trên Codex/Antigravity, chưa có nơi lưu chung được xác nhận. 5 agent được gọi theo vai trò trong phiên hiện tại, không kích hoạt 5 cuộc chat riêng biệt.
- Chưa có test xử lý conflict ghi thật/mất kết nối agent hay deploy thực tế.
- Không có ứng viên Staging/Production. Lock game vẫn UNINITIALIZED. LOG-001/002 và PM-001 ở Review, không phải Released.
- Mẫu dry-run nằm trong [backlog fixture](fixture/MASTER_BACKLOG.md) và [lock fixture](fixture/AGENT_LOCK.md); để tái hiện tạo bản copy V2 và dùng 2 file fixture thay thế trong bản copy, chỉ cho đọc/ghi report. Tuyệt đối không áp những task giả vào backlog thật.


## V3-DRY — phiên thực thi thật

Đọc [Sync Report do chính Agent ghi](V3-DRY/00_PROJECT_MANAGER.md). Báo cáo V2 bên trên được giữ lịch sử.
