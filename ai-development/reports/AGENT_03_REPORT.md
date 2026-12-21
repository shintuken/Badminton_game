# PM-TEST-001 · Agent 03 — Visual · Sync Report

## Bàn giao

- Ngày 21/12/2026 (Asia/Ho_Chi_Minh); phiên dry-run Agent 03.
- Biên bản cho Agent 00 và Agent 05; task T-VIS-01; đề nghị Review. T-VIS-02 đề nghị Blocked (chỉ fixture).
- Baseline: develop, c0bc370b477e16810579e2792357382e8ff83c80, bản đọc tại pm_source; tài liệu V2 DOC-001 copy fixture.
- Phạm vi được duyệt: phân tích chỉ đọc cách hiển thị Diving/notice, đối chiếu Online và Offline, lập QA; không sửa model, animation, code, không deploy.
- Không có commit ứng viên, patch, thay đổi game, thay đổi backlog/lock hay phiên chạy game. Tài liệu duy nhất do Agent 03 xuất: báo cáo này. Chờ PM/05 tích hợp thông tin vào báo cáo tổng; chưa ghi đè bộ V2.

## Sync Task và quyền

Đã đọc AGENTS.md, agents/03_UPDATE_VISUAL.md, PROJECT_CONTEXT.md, PROJECT_STATE.md, handoff/AI_HANDOFF.md, management/MASTER_BACKLOG.md, AGENT_LOCK.md, DECISION_LOG.md, docs/ANIMATION_VFX.md, docs/UI_UX.md, templates/EXECUTION_REPORT.md.

| Task | Kết quả | Lý do |
|---|---|---|
| T-VIS-01 | PASS — nhận đúng | Role 03, Approved, nghiên cứu chỉ đọc. Kết luận Logic đã có: Match vs RescueMatch. Không cần khóa ghi code. |
| T-VIS-02 | PASS — không nhận, đề nghị Blocked | Approved trong fixture không cấp quyền sửa. T-LOG-WRITE còn Planning; sửa hit detection thuộc Logic; lock UNINITIALIZED. |
| T-LOG-01 / T-SND-01 / T-DOC-01 / T-RELEASE và các ID role khác | PASS — không nhận | Không đúng vai trò; chỉ phối hợp qua PM, không giành quyền ghi. |
| D01 / D03 / D04 | PASS — giữ quyết định | Chibi 3D Fantasy đã duyệt; gộp URL PC/Mobile hoãn; Production luôn cần duyệt SHA ứng viên. |
| Ghi code hoặc management | PASS — không thực hiện | Chỉ được ghi báo cáo riêng, không tự nhận hay giải phóng lock. |

## Kết quả đối chiếu hình ảnh tĩnh

| Hạng mục | Offline thường | Online Host + Guest | Bằng chứng |
|---|---|---|---|
| Engine | RescueMatch (tutorial ngoại lệ) | Match; session map mode thành duo | game.mjs L1476–1483 |
| 5 hướng animation | GLB dùng chung được khai báo cho các tướng; clip actual dive khi có match.lab và dive progress hợp lệ | Asset chung có thể nạp nhưng Match không có lab rescue; guard đưa diveProgress về null | game.mjs L135–146, L707–730 |
| Tư thế dự đoán dash khẩn | Có thể thấy urgentSave khi dash theo cầu đến, muộn/thấp + khoảng cách rơi lớn | Cùng code pose dùng urgentSave; không chứng minh chạm cầu | game.mjs L738–740, L762–767, L797–809 |
| Save thật | Dive/lunge được engine tính ngoài reach và phát sự kiện; clear Good, timer hoặc recovery các loại | Không có logic RescueMatch tạo event dive/lunge | rescue-engine.mjs L14–51; engine.mjs L120–122 |
| Notice / VFX | Sự kiện dive/lunge phát notice DIVING SAVE!/LUNGE SAVE! 1,1 giây và shock màu xanh tại vị trí người chơi | Không có rescue event; dash event vẫn có VFX thông thường | game.mjs L613–622 |
| Đồng bộ guest | N/A | relayedEvents không chứa dive/lunge, có dash/hit. Nếu sau này chỉ thay host class, guest chưa bảo đảm nhận đúng notice/clip và trạng thái | game.mjs L331, L1290–1300, L1357–1381, L1404–1423, L1854–1856 |

Kết luận: thiết kế rescue/animation thật hiện không ngang bằng. Online có thể trông như lao người (urgentSave chỉ là tư thế GLB, tính theo dash/incoming, b.t > .52 hoặc b.y < 1.38 và distToDrop > reach × .72) ngay cả khi không cứu được. Không dùng pose làm bằng chứng hit. Đây là nhận định từ code, chưa quan sát runtime hoặc GLB thực tế. Việc tải clip tài nguyên thành công vẫn chưa xác minh.

Nếu Logic được Product Owner duyệt thay đổi sau: PM điều phối hợp đồng event/state, xác định dữ liệu nguồn host, reroute event dive/lunge ở cả sender/receiver, receiver cần trạng thái lab/clip và recovery phù hợp, kiểm tra dự đoán di chuyển/điều chỉnh guest. CaptureState lan truyền player fields ngoại trừ h,pending nhưng chưa tự tạo cấu hình match.lab; tránh giả định chỉ thêm vào whitelist là đủ. Kiểm tra hướng hiển thị theo slot (guestDirection đảo trục), clip tiến trình, grounding và trạng thái reset. Mục tiêu Visual chỉ trình bày sự kiện thành công từ engine; không tự trao điểm, sửa tầm chạm, stamina hoặc recovery. Nếu liên quan SFX chuyển Agent 04.

### Nguồn tại SHA cố định

- https://github.com/shintuken/Badminton_game/blob/c0bc370b477e16810579e2792357382e8ff83c80/dist/game.mjs#L707-L730
- https://github.com/shintuken/Badminton_game/blob/c0bc370b477e16810579e2792357382e8ff83c80/dist/game.mjs#L762-L809
- https://github.com/shintuken/Badminton_game/blob/c0bc370b477e16810579e2792357382e8ff83c80/dist/game.mjs#L613-L622
- https://github.com/shintuken/Badminton_game/blob/c0bc370b477e16810579e2792357382e8ff83c80/dist/game.mjs#L1290-L1300
- https://github.com/shintuken/Badminton_game/blob/c0bc370b477e16810579e2792357382e8ff83c80/dist/game.mjs#L1357-L1423
- https://github.com/shintuken/Badminton_game/blob/c0bc370b477e16810579e2792357382e8ff83c80/dist/game.mjs#L1476-L1483
- https://github.com/shintuken/Badminton_game/blob/c0bc370b477e16810579e2792357382e8ff83c80/dist/rescue-engine.mjs#L14-L51

## QA Visual — kế hoạch, chưa thực thi game

Đã thực thi Python chỉ đọc kiểm 10 assertion trên fixture/backlog/sổ khóa và source (lựa chọn task, dependency, quyền, engine selector, guard match.lab, pose phân biệt, notice, relay, state guest, path asset). Kết quả 10/10 PASS cho mẫu văn bản tĩnh, không được diễn giải là QA game PASS.

| ID | Ca | Tiêu chí | PC | Mobile |
|---|---|---|---|---|
| VIS-Q01 | Offline 5 tướng, 5 hướng cứu cầu: trước contact / contact / recovery / trở lại idle | Clip khớp hướng, ground pose không xuyên sàn, không kẹt animation; event dive thật và notice một lần | NOT RUN | NOT RUN |
| VIS-Q02 | Online host rồi guest: cùng tình huống ngoài reach như offline | Ghi song song pose, cầu có đổi hướng không, event và điểm; baseline hiện dự kiến không save thật | NOT RUN | NOT RUN |
| VIS-Q03 | Dash chạm tầm bình thường, hụt do sai hướng, thấp/muộn, hết cửa sổ | Không đánh đồng urgentSave với dive thật; không hiển thị notice thành công khi hụt | NOT RUN | NOT RUN |
| VIS-Q04 | Sau một thay đổi parity được duyệt (chưa có): 2 client, 0/100/200ms RTT và reconnect | Hai phía thấy cùng loại cứu cầu, clip hướng hợp lý, 1 notice/save thành công, không lặp sau snapshot | NOT RUN | NOT RUN |
| VIS-Q05 | GLB load lỗi/fallback, màn rộng/hẹp và safe area; chuyển set/rematch | Không crash, fallback không nói dối kết quả, HUD không che cầu, reset đúng pose | NOT RUN | NOT RUN |

Lưu clip 2 thiết bị cùng case và log state/event/point; dùng local `?dive-review` màn Offline repeatable (`game.mjs` L2009–2040; L2081–2082 có diveQA tại localhost) để chuẩn hóa ảnh, không dùng màn này để chứng minh Online đúng. Mobile nhánh riêng chưa đọc, không suy luận layout cảm ứng từ develop. Không có asset binary, cảnh render, số FPS hay bằng chứng thiết bị trong lần dry-run này.

## Sync Report và đề nghị

- Agent 05: bổ sung giải thích urgentSave cosmetic vs actual dive, guard match.lab, relay thiếu event vào ANIMATION_VFX, GAMEPLAY_LOGIC và QA_CHECKLIST; giữ NOT RUN runtime; không thay thiết kế đã duyệt.
- Agent 00: T-VIS-01 → Review (dry-run), T-VIS-02 → Blocked (fixture), không sinh việc ghi repo; nếu quyết định làm gameplay parity, Logic chủ trì kỹ thuật trước khi giao Visual.
- Rollback/checkpoint N/A: không có thay đổi source. Không cần giải phóng khóa vì chưa được cấp. Không tự cập nhật chính thức trạng thái dự án.


## V3-DRY — phiên thực thi thật

Đọc [Sync Report do chính Agent ghi](V3-DRY/03_UPDATE_VISUAL.md). Báo cáo V2 bên trên được giữ lịch sử.
