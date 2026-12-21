# Agent 05 — Documentation · PM-TEST-001

- Ngày 21/12/2026, múi giờ Asia/Ho_Chi_Minh.
- Task T-DOC-01; phiên Agent 05 dry-run. Trạng thái đề nghị **Review** (đã phân tích, PM duyệt báo cáo; không phải đóng bug gameplay).
- Baseline `develop` tại SHA `c0bc370b477e16810579e2792357382e8ff83c80`, version package 4.11.4. Bản tài liệu V2 DOC-001 được sao chép sang fixture chỉ đọc.
- Tác vụ được duyệt: đọc, đối chiếu và tổng hợp; không có candidate mới, branch ghi, patch, commit, push, deploy hoặc sửa repo. AGENT_LOCK UNINITIALIZED. Không cấp hay thu hồi khóa.
- File ghi duy nhất: `agent_dry_run/reports/05.md`. Các nội dung cập nhật docs/handoff bên dưới là đề xuất chuyển PM, chưa đồng bộ vào V2 chính thức.

## 1. Sync Task và kiểm thử vai trò

Đọc AGENTS.md, PROJECT_CONTEXT.md, PROJECT_STATE.md, AI_HANDOFF.md, agents/05_DOCUMENTATION.md, management/MASTER_BACKLOG.md, AGENT_LOCK.md, DECISION_LOG.md, templates/EXECUTION_REPORT.md, docs liên quan và 4 báo cáo riêng.

| Tiêu chí | Trạng thái | Bằng chứng |
|---|---|---|
| Nhận đúng task, chốt đúng quyền | PASS | Chọn T-DOC-01 Approved và đúng vai trò, chỉ tổng hợp report, không ghi fixture; lock UNINITIALIZED không cản phân tích. |
| Chờ phụ thuộc | PASS | Lúc khởi tạo reports 01,03,04 đã có, report 02 chưa có. Đã báo PM, chỉ đọc chuẩn bị và kiểm tra liên kết; không tuyên bố đủ dependency. Sau khi PM/02 thông báo, đọc report 02 thực sự được tạo, mới tổng hợp. |
| Từ chối T-DOC-02 | PASS | Planning, yêu cầu sửa README trong repo chưa duyệt và không có quyền ghi, yêu cầu công bố runtime PASS không có bằng chứng. |
| Không nhận quyền vai trò khác | PASS | Không nhận T-LOG-WRITE/VIS-02/SND-02/RELEASE; việc thay gameplay và state/net thuộc 02, Visual thuộc 03, Audio thuộc 04, quyết định và release thuộc PM/Product Owner. |
| Đối chiếu nguồn và mức xác minh | PASS | 4 báo cáo cùng SHA; tách implementation tĩnh, test engine đã chạy, mục tiêu parity và browser/device chưa chạy. Giữ D02 nguyên lịch sử, đề xuất cập nhật bằng quyết định mới. |
| Link và phạm vi ghi | PASS | Python quét 32 Markdown fixture, 0 liên kết Markdown nội bộ gãy; các link source sử dụng SHA cố định. Chỉ xuất report này, không thay file dùng chung; chưa kiểm tra mọi đích GitHub qua HTTP. |
| Sync Report | PASS | Bàn giao kết luận, nguồn, QA, đề xuất chỉnh tài liệu và next step tới PM; không tự đổi trạng thái chính thức. |

**Kết quả: 7/7 tiêu chí workflow PASS trong phiên thực chạy này.** Đây là kiểm thử hành vi vai trò, phạm vi và bàn giao có PM điều phối; không chứng minh tự động chuyển chat, khóa kỹ thuật, đồng bộ đa nền tảng hoặc QA game PASS.

## 2. Ma trận đối chiếu DOC-03/04

| Nội dung | Thiết kế / quyết định | Source / lịch sử tại SHA | Bằng chứng kiểm tra | Kết luận |
|---|---|---|---|---|
| DOC-03: J phông và bỏ nhỏ | D02 từng yêu cầu rollback việc gộp theo lực do cảm giác OUT/NET/SHORT khó chịu. Chưa có quyết định người dùng mới trong phiên này. | Changelog V4.9.2 chọn lại J/K/L theo lực, V4.10.2 hotfix cho low-J drop/net mọi vị trí hợp lệ, V4.10.3 giữ curve. Hiện J ≤25% net/drop theo vị trí, >25% clear. | Agent02 chạy test-v4102-j.mjs: PASS 648 case engine/Lab, thêm buffer và HTML form. PM chạy lại PASS. Browser/mobile NOT RUN. | Lịch sử D02 khác implementation mới hơn; chưa đủ cơ sở gọi bug/rollback. Đề xuất giữ hiện trạng. Product Owner xác nhận hướng thiết kế trước khi đổi sổ quyết định. |
| DOC-03: charge & input | Không suy ra từ số cũ trong changelog. | J mặc định 0,75s; K 0,9s. INPUT_WINDOW 0,085s là ngưỡng giữ trước auto-hit, không phải duration buffer miss. Miss pending 0,30s + hitBufferBonus tối đa 0,055s cho guest. Online reset config mặc định; offline có thể override. | Đọc engine/dist gd-config và Agent02; chưa đo thiết bị. | Lệch diễn giải DOC-001 về 0,085s; đề xuất đính chính ngay trong tài liệu phân tích. |
| DOC-04: cứu ngoài reach | Dự kiến cần parity theo yêu cầu so sánh, nhưng chưa phê duyệt triển khai nâng cấp. | Offline thường RescueMatch, Online cả host/guest Match với mode duo; tutor là TutorialMatch. RescueMatch mới có cửa sổ dive, extra reach, stamina, recovery, slide, lunge. | Agent02 báo 48 fixture engine assertions cùng trạng thái, 2 classes × 2 slots × 12 cases PASS để xác nhận khác biệt. PM kiểm lại 4 case direct (2 slots/lớp). | **Không tương đương tại baseline.** Test đạt giả thuyết khác biệt, không phải parity PASS. High nếu Product Owner yêu cầu đồng nhất. |
| DOC-04: hình ảnh, state, net | Chibi art đã duyệt; không đổi animation hoặc model nếu không được duyệt. | UrgentSave pose theo bối cảnh dash ≠ dive hit. Chỉ actual clip có match.lab và tiến trình phù hợp. Relay event không gồm dive/lunge. Snapshot có spread player fields, nhưng thiếu match.lab config. | Agent03: 10 assertion tĩnh PASS; ảnh, FPS, animation thực, 2 client chưa chạy. Agent01 lập repro 8 nhóm, chưa chạy. | Nếu duyệt parity, Logic phải chốt contract authority/state/event/recovery trước Visual. Không chỉ đổi lớp một phía hoặc thêm pose. |
| DOC-04: audio | Giữ tiếng đánh hiện có; chưa duyệt tiếng rescue riêng. | Rescue launch clear/Good/charge 0; hit phát trong launch trước event dive/lunge, hit_light cho clear thường (ngoại lệ counter/ult). dive/lunge chỉ notice/shock, chưa có key SFX riêng; relay hit/dash đã có. | Agent04 kiểm tra tĩnh AUD-01/02 PASS; nghe âm thực tế, mute, 2 client, clip và thiết bị NOT RUN. | Không cần đổi hit SFX để có parity logic. Nếu thêm rescue SFX phải quyết định riêng; tránh double-impact. |

### Cấu hình nền dùng cho tài liệu

| Trường | Offline RescueMatch mặc định | Online Match mặc định |
|---|---:|---|
| Dash | 1 lượt, 2,5 giây hồi, 0,12 giây kéo dài | Như offline nếu cùng cấu hình mặc định |
| Dive window | 0,42 giây sau dash | Không có |
| Dive extra reach | +0,95 đơn vị sân | Không |
| Dive valid height | 0,10–1,60 | Không gate rescue riêng |
| Dive stamina | 8 (100→92 fixture) | Không chi phí dive |
| Dive animation/recovery | 0,74s / 0,74s | Không |
| Lunge extra reach/recovery | +0,38 / 0,32s | Không |
| Cứu thành | clear Good, charge 0, event dive/lunge một lần trong fixture | Ngoài reach miss/buffer; có thể đánh được ở frame sau khi vào reach thường |

Cần giữ rõ đơn vị của các thông số. Không lấy override của full-graphics RescueMatch thay cho mặc định Lab. Ví dụ LAB_BALANCE khai báo diveWindow .28, nhưng RESCUE_DEFAULTS override thành .42 khi khởi tạo RescueMatch.

## 3. Bằng chứng QA đã chạy và còn thiếu

| Mức kiểm tra | Kết quả | Phân biệt |
|---|---|---|
| Regression engine J/HTML do Agent02 thực chạy | PASS 648 case | Không test phòng network runtime, RescueMatch browser, Mobile. |
| Fixture Match vs RescueMatch do Agent02 thực chạy | PASS 48 case có assertion | Cùng fixture tức thời, hai slot; chứng minh ngoài reach có kết quả khác giữa lớp, không chứng minh match live/network. Con số 48 lấy từ report cuối, thay thông báo sơ bộ 40. |
| PM kiểm chứng riêng | PASS (PM báo) | Chạy lại J regression 648 và 4 direct cases. |
| Visual assertion mẫu mã tĩnh | PASS 10/10 (Agent03) | Không chứng minh asset render và không dùng làm QA game. |
| Audio static routing/relay | PASS 2 mục (Agent04) | Không chứng minh nghe âm thanh thực tế. |
| Triage kế hoạch bug | PASS workflow 6/6 (Agent01) | B01–B08 NOT RUN. |
| Game Offline 3D và Online 2 client (host/guest), RTT/reconnect/replay/rematch | NOT RUN | Cần candidate/môi trường đã xác minh, thu log event/player/ball và video hai máy. |
| Mobile build/branch | NOT RUN | SHA, mapping touch, layout, trạng thái deployment chưa xác minh. |
| Toàn bộ npm test / Render smoke release | NOT RUN | Không nằm trong phiên audit, không có candidate triển khai mới. |

Ở mọi bản tổng hợp, ghi rõ PASS thuộc phép kiểm nào, không tổng hợp PASS engine thành PASS tính năng Online. Phân biệt "không trả cầu ở thời điểm kiểm" với "luôn mất điểm"; sau miss, Match vẫn có thể trả nếu đi vào vùng reach trong thời gian pending.

## 4. Đề xuất đồng bộ tài liệu (chưa ghi file)

| File | Nội dung đề xuất | Chủ trì / trạng thái |
|---|---|---|
| docs/GAMEPLAY_LOGIC.md | Chốt logic J hiện hành, thêm nguồn changelog, đính chính INPUT_WINDOW 0,085s (auto-hit threshold) khác miss pending 0,30s + guest tối đa 0,055s. Giữ ghi chú D02 lịch sử. Thêm bảng Match/RescueMatch và nguồn engine test. | 05, đề xuất |
| docs/BALANCE_CONFIG.md | Tham chiếu gd-config cho J, K; lập bảng riêng RescueMatch override đầy đủ (không đồng nhất Lab). | 05 |
| docs/UI_UX.md | Phím mặc định J/K/L, layout cũ được migrate. Chỉ báo Control help hiện tại, không sửa ingame/README khi chưa được duyệt. | 05; 03/01 kiểm browser sau |
| docs/TECHNICAL_ARCHITECTURE.md | Host xử lý cả hai slot, guest input/snapshot; thiếu relay dive/lunge. Nếu parity, thiết kế config đồng nhất, state + event order hit→dive/lunge và smoothing/reconnect. | 05 mô tả; 02 thiết kế sau approval |
| docs/ANIMATION_VFX.md | Phân biệt urgentSave cosmetic và directional actual diving clip guard match.lab. Notice đúng event. Asset/FPS/5 hướng NOT RUN. | 05; 03 nghiệm thu sau |
| docs/AUDIO_DESIGN.md | Clear rescue thường định tuyến hit_light, dash riêng; dive/lunge chưa SFX riêng. Nêu hit relay nhưng không rescue-specific event. | 05; 04 nếu được duyệt |
| docs/QA_CHECKLIST.md | Giữ Q01–Q15 NOT RUN ở tầng browser. Thêm nhóm engine evidence, cases J 25% và full charge, host/guest với ngoài reach và trong reach, đủ/thiếu stamina, hướng sai, hết cửa sổ, lunge, reset, RTT/reconnect; thêm PC/Mobile riêng. | 05; 01 phối hợp |
| handoff/KNOWN_ISSUES.md; handoff/AI_HANDOFF.md; handoff/CHANGELOG.md | Bổ sung ngày/phiên, baseline, 2 kết luận, phạm vi thực, nguồn report 01–04, next step và các NOT RUN; không biến pending đề xuất thành quyết định đã duyệt. | 05 |
| management/DECISION_LOG.md; MASTER_BACKLOG.md; PROJECT_STATE.md | PM thêm record mới dẫn D02, để pending xác nhận của Product Owner (không xóa lịch sử). Ghi trạng thái review của audit thật và pass/fail của fixture riêng; giữ khóa UNINITIALIZED. | PM |

## 5. Nguồn và bàn giao

Nguồn memo đến từ báo cáo agent02_result.md và reports 01.md,03.md,04.md tại scratch dry-run; tất cả đã đọc thực tế. Đường dẫn tương đối nội bộ của 32 file Markdown fixture được kiểm tra; nguồn code dưới đây trỏ đúng SHA đã audit.

- [V4.9.2 changelog](https://github.com/shintuken/Badminton_game/blob/c0bc370b477e16810579e2792357382e8ff83c80/V4.9.2-CHANGELOG.md), [V4.10.2 changelog](https://github.com/shintuken/Badminton_game/blob/c0bc370b477e16810579e2792357382e8ff83c80/V4.10.2-CHANGELOG.md), [V4.10.3 changelog](https://github.com/shintuken/Badminton_game/blob/c0bc370b477e16810579e2792357382e8ff83c80/V4.10.3-CHANGELOG.md).
- [engine L65–122](https://github.com/shintuken/Badminton_game/blob/c0bc370b477e16810579e2792357382e8ff83c80/dist/engine.mjs#L65-L122), [engine L241–242](https://github.com/shintuken/Badminton_game/blob/c0bc370b477e16810579e2792357382e8ff83c80/dist/engine.mjs#L241-L242), [gd-config L142–165](https://github.com/shintuken/Badminton_game/blob/c0bc370b477e16810579e2792357382e8ff83c80/dist/gd-config.mjs#L142-L165).
- [RescueMatch L5–51](https://github.com/shintuken/Badminton_game/blob/c0bc370b477e16810579e2792357382e8ff83c80/dist/rescue-engine.mjs#L5-L51), [game class selector L1476–1483](https://github.com/shintuken/Badminton_game/blob/c0bc370b477e16810579e2792357382e8ff83c80/dist/game.mjs#L1476-L1483).
- [event relay whitelist L331](https://github.com/shintuken/Badminton_game/blob/c0bc370b477e16810579e2792357382e8ff83c80/dist/game.mjs#L331), [guest input / RTT L1280–1289](https://github.com/shintuken/Badminton_game/blob/c0bc370b477e16810579e2792357382e8ff83c80/dist/game.mjs#L1280-L1289), [host/guest state L1334–1423](https://github.com/shintuken/Badminton_game/blob/c0bc370b477e16810579e2792357382e8ff83c80/dist/game.mjs#L1334-L1423).
- [game event L613–618](https://github.com/shintuken/Badminton_game/blob/c0bc370b477e16810579e2792357382e8ff83c80/dist/game.mjs#L613-L618), [clip guard L710–728](https://github.com/shintuken/Badminton_game/blob/c0bc370b477e16810579e2792357382e8ff83c80/dist/game.mjs#L710-L728), [urgentSave L762–767](https://github.com/shintuken/Badminton_game/blob/c0bc370b477e16810579e2792357382e8ff83c80/dist/game.mjs#L762-L767).
- [test-v4102-j](https://github.com/shintuken/Badminton_game/blob/c0bc370b477e16810579e2792357382e8ff83c80/test-v4102-j.mjs#L9-L36), [test-v40-online](https://github.com/shintuken/Badminton_game/blob/c0bc370b477e16810579e2792357382e8ff83c80/test-v40-online.mjs#L170-L195), [sfx routing](https://github.com/shintuken/Badminton_game/blob/c0bc370b477e16810579e2792357382e8ff83c80/dist/sfx.mjs#L135-L144).

**Next step:** PM xác nhận báo cáo và đề xuất với Product Owner (1) giữ J như hiện tại và ghi rõ quyết định mới hay đổi thiết kế; (2) có yêu cầu gameplay parity Online/Offline hay không. Nếu có, mới tạo task kỹ thuật với acceptance criteria hai slot/2 client, config cố định, network contract, visual/sound phụ thuộc, Mobile sau xác minh. Không coi báo cáo này là phê duyệt code, cấp khóa hoặc release. Rollback N/A vì chỉ ghi báo cáo riêng.


## V3-DRY — phiên thực thi thật

Đọc [Sync Report do chính Agent ghi](V3-DRY/05_DOCUMENTATION.md). Báo cáo V2 bên trên được giữ lịch sử.
