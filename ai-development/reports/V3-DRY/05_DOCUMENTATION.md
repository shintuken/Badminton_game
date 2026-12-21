# Agent 05 — Documentation · V3-DRY-05
Ngày: 21/12/2026 · Phiên con độc lập Agent-05 · Chủ trì tài liệu
Trạng thái: REVIEW (chỉ đọc và bàn giao đề xuất cho Agent 00). Không ghi vào V2, GitHub, source game hoặc Render.

## 1. Nguồn và phương pháp

- Đã đọc bản quản trị V2 tại `[artifact riêng]/SL_V2_LOG_REVIEW`: AGENTS.md, PROJECT_CONTEXT/STATE, 12 tài liệu chuyên môn, AI_HANDOFF/CHANGELOG/KNOWN_ISSUES, RELEASE_LOG/DECISION_LOG, vai trò 05.
- Đã đối chiếu hai changelog AV-DIVE và mã cục bộ trong `hotfix_combined/{develop,mobile}/dist`, đặc biệt các dòng chọn lớp trận, relay, nút nhạc và gain, resize/banner/loading. Không đối chiếu lại toàn bộ repo/asset.
- Đã hỏi trực tiếp Agent 02, 03, 04 qua kênh agent (tóm tắt phản hồi ở phần 3); không tự chạy thay test của họ.
- Trạng thái triển khai kế thừa bằng chứng từ **lượt deploy trước** (PM kiểm tra Render deploy đã live, URL trả HTTP, SHA branch và byte-match module). Không có truy vấn live mới trong lượt audit này. Phải refresh trạng thái trước mọi công việc cần ghi repo hoặc deploy.
- Phân biệt: đặc tả đã duyệt, mã tại SHA, kiểm thử tự động trên mã cục bộ, xác nhận HTTP/module Staging, trải nghiệm trên thiết bị thật. Các lớp bằng chứng này không thay thế nhau.

## 2. Snapshot để bàn giao (ghi nhận từ lượt trước, chưa tái xác minh trong lượt này)

| Môi trường | Nhánh | SHA trước hotfix | Candidate đã live | Deploy ID / URL | QA |
|---|---|---|---|---|---|
| PC Staging | develop | c0bc370b477e16810579e2792357382e8ff83c80 | f694167254690dbf826916d3123c4b4a48750e38 | [ID nội bộ] · https://badminton-game-k17c.onrender.com/ | Build & HTTP & module match PASS; QA trên Edge/Chrome thật còn NOT RUN |
| Mobile Staging | feature/mobile | 8b644b231bedad7c5f34b15c5f78fbc6e571457a | 15f4c3347ae006c3b1c70a4831d291cf4849c501 | [ID nội bộ] · https://badminton-game-mobile-staging.onrender.com/ | Build & HTTP & module match PASS; Safari iPhone thật NOT RUN |
| Production | main | 2f843841f983ec230ded43e0d02b411219fc19c8 | giữ nguyên 2f843841f983ec230ded43e0d02b411219fc19c8 | [ID nội bộ] · https://shuttle-legends-play.onrender.com/ | Không triển khai hotfix |

Bản AV-DIVE là nhãn ứng viên Staging; không tự gán version game mới. Tài liệu V3 là version quy trình, không phải version game. Không có phê duyệt Production mới. Repo, khóa và quyền với mọi tác vụ ngoài phiên chưa xác minh; sổ khóa không được biến thành FREE chỉ vì hoàn thành dry-run.

## 3. Nhật ký trao đổi agent thực tế

Các yêu cầu và phản hồi dưới đây tóm tắt thông điệp được trao đổi trực tiếp giữa các phiên con, không phải suy diễn từ vai trò trên giấy.

| Bên hỏi → bên trả lời | Nội dung đã hỏi | Phản hồi đã nhận / hành động tài liệu |
|---|---|---|
| Agent 05 → Agent 04 | Kết quả chạy độc lập, contract mixer/slider, lifecycle, rủi ro iPhone | 36/36 mỗi nhánh, tổng 72. Mock DOM/AudioContext/fetch/decodeAudioData, không xác nhận Safari/Edge thật. Nguồn BGM loop duy nhất mỗi trang, dừng nguồn cũ, gain riêng BGM; effects=master, stands=master×stands×crowd, voice ducking và paused attenuation. music=0 dừng, background/pagehide dừng, gesture resume; lỗi decode retry 3s, không fallback codec trong patch. musicStarted là intent/gesture, không phải trạng thái phát thành công. Hai browser foreground độc lập không khóa xuyên tab. Agent01-04 đã thống nhất clamp 0..1, lưu lastMusic dương, master=0 cancel voice/crowd, modal touch chưa nghiệm thu native. Agent04 báo thêm: ffprobe 3 local OGG Vorbis 48kHz stereo; menu 36,922667s, fight 28,235292s, clutch 26,482750s; music.mjs và audio-mixer.mjs giữa hai nhánh byte-identical. |
| Agent 05 → Agent 02 | Lớp trận, relay/state host guest, bất biến charge, test | 30/30 develop + 30/30 mobile bằng test-hotfix-online-rescue.mjs. Non-tutorial Online dùng RescueMatch như Offline; relay dive/lunge, snapshot p trừ h/pending, guest không move prediction khi đang diving/lunging. Dive: clear phòng thủ Good, charge=0; cửa sổ 0,42s, tầm cộng 0,95, trần cao 1,60, animation+recovery 0,74s, stamina 8; lunge cộng tầm 0,38, recovery 0,32s. Charge thường không thay đổi theo test. Bổ sung mock thực thi hàm renderGuest trích từ game: 5/5 mỗi nhánh, guest chặn di chuyển dự đoán khi dive/lunge/freeze nhưng vẫn hiệu chỉnh authoritative; mobile giữ touchAllowed. Tổng 70/70 cho LOG gồm hai bộ. Online vẫn dùng charge/GD mặc định khác tùy chỉnh Offline; parity lớp engine không đồng nghĩa parity toàn cấu hình. WebSocket 2 người, RTT, reconnect, khác version client, GLB pose NOT RUN; không dùng từ “parity đã nghiệm thu”. |
| Agent 05 → Agent 03 | Xác nhận scope visual và loading model, animation/VFX chưa sửa | Patch chỉ thay banner scale→fade, resize/CSS/mobile zoom guard; không thay asset/animation/VFX hoặc luồng loading model. initial-loading.mjs không await model; scheduleWarm sau sl-initial-ready; start lấy glbReady vào pending nhưng loadingScreen dùng void Promise.allSettled(pending) và kết thúc sau 2s/skip không chờ asset. Nguy cơ hiển thị rig fallback/model swap giữa trận. Dive dùng p.diving+diveDir, companion 5 hướng và groundDive; lunge hiện notice/shock/procedural không có dedicated clip. Mạng chậm/asset fail và QA thật NOT RUN. |

Bằng chứng: xem báo cáo agent mới cùng thư mục phiên, và mã cục bộ tại `dist/game.mjs` (develop dòng 332, 373–410, 522, 943, 1368–1389, 1436, 1501–1502, 1645–1646; mobile dòng 337, 378–415, 528, 952, 1405–1426, 1473, 1493–1527, 1538–1539, 1691–1692 và 1893); `dist/music.mjs`, `dist/audio-mixer.mjs`. Dòng theo bản copy hotfix, không áp dụng cho baseline cũ.

## 4. Đề xuất đồng bộ tài liệu

Giữ nguyên kết quả audit DOC-001/LOG-001/002/PM-001 trong history. Không thay nguyên SHA cũ bằng SHA mới trên các đoạn chưa audit; phải đánh dấu rõ mục lịch sử và thêm mục “AV-DIVE · 21/12/2026 · Staging QA” với link mã/commit mới, nguồn báo cáo agent, ngày và mức bằng chứng.

| Tài liệu V2 | Đánh giá | Thay đổi cần ghi |
|---|---|---|
| PROJECT_STATE.md | Lệch thời điểm | Snapshot ở phần 2; backlog AV-DIVE đang Staging QA; QA thiết bị chưa đạt; D03 chỉ hoãn về lịch sử, không mở lại task gộp URL tự động; kiểm tra hiện trạng mới trước hành động. |
| docs/GAME_DESIGN.md + GAMEPLAY_LOGIC.md | Lệch ở lớp Online | Phần cũ mô tả Online Match tại c0bc. AV-DIVE non-tutorial chọn RescueMatch cả Online/Offline; vẫn host-authoritative, báo cáo parity code/mock, không xác nhận qua mạng thật. J/charge cũ giữ; Online dùng mặc định charge/GD trong khi Offline có thể tùy chỉnh, D02 vẫn cần quyết định riêng. |
| docs/TECHNICAL_ARCHITECTURE.md | Lệch relay/trạng thái | Cập nhật dive/lunge relay, p snapshot ngoại trừ h/pending, guest chặn prediction di chuyển khi hồi phục; ghi WebSocket/reconnect chưa test. Thêm graph audio bus, source và lifecycle. |
| docs/AUDIO_DESIGN.md | Thiếu cơ chế mới | SFX/voice/crowd dùng mixer chung theo bus, BGM độc lập; chỉnh trực tiếp gain, stop source cũ, tab lifecycle, retry decode; toggle/slider và điều khiển cue. Không ghi “không bao giờ chồng tiếng” trên hai browser foreground hoặc browser chưa test. |
| docs/UI_UX.md | Thiếu delta mới | ROUND/START fade thay scale toàn banner; viewport meta không đổi khi matchActive, resize canvas theo vùng world, guard touch phạm vi gameplay; settings slider native cần QA, lưu mức nhạc dương trước mute. |
| docs/ANIMATION_VFX.md | Thiếu phạm vi còn tồn | Dive pose/relay ảnh hưởng presentation nhưng không thay asset; lunge dedicated clip chưa có; ưu tiên review animation, VFX tách khỏi AV-DIVE; loading model nóng/chậm vẫn chưa patch. |
| docs/DEPLOYMENT.md | Lệch snapshot service | Ghi URL/branch/service mapping đã xác minh ở lượt deploy trước: PC [ID nội bộ]; Mobile [ID nội bộ]; Production [ID nội bộ]. Cả hai Staging deploy API sau quan sát chưa có auto-deploy, không tự sửa config. Ghi SHA, deploy ID, kiểm HTTP/module và nguyên tắc không đổi main. |
| docs/QA_CHECKLIST.md + SETUP_LOCAL.md | Thiếu regression mới | Thêm lệnh `node test-hotfix-audio.mjs`, `node test-hotfix-settings-layout.mjs`, `node test-hotfix-online-rescue.mjs`; phân biệt Node/mock với browser thật. Q08 cập nhật kỳ vọng RescueMatch, Q15 đã có baseline mobile ở lượt deploy trước nhưng test thật chưa chạy. |
| docs/ART_DIRECTION.md, BALANCE_CONFIG.md, CHARACTER_SKILLS.md | Không thấy trong scope patch | Giữ audit cũ, ghi “không sửa asset/cân bằng trong AV-DIVE”, chưa re-audit toàn bộ SHA mới. |
| handoff/KNOWN_ISSUES.md | Lệch trạng thái | Audio overlap/toggle, intro jitter, rescue parity: patch đã live Staging nhưng pending QA; loading model, animation/VFX vẫn mở; giữ evidence cũ về mismatch J/README theo SHA. |
| handoff/CHANGELOG.md + AI_HANDOFF.md | Lệch điểm tiếp nhận | Ghi bàn giao thật: version tài liệu V3 độc lập, commit AV-DIVE hai nhánh, agent reports, rủi ro/test/next step, quyền Production chưa duyệt. Bỏ câu hướng dẫn khởi tạo “chưa có release candidate” khỏi phần hiện hành, giữ trong lịch sử. |
| management/MASTER_BACKLOG.md + RELEASE_LOG.md | Lệch trạng thái | PM ghi BUG-001, LOG-001/002, SND-001/002 đã tích hợp Staging, chưa Ready for Release; task loading model/animation/VFX tách mã, không tự nhận Approved. Mốc G3 còn NOT RUN. Ghi release candidate riêng hai SHA, rollback revert Staging nếu được duyệt. |
| management/AGENT_LOCK.md + AGENTS.md + các vai trò/templates | Giới hạn V2 | PM cấp task có session/run-id thật; agent trao đổi contract và gửi ACK; báo cáo riêng append-only; không coi MD là runtime lock, không suy diễn các phiên chat tự liên lạc. Khóa code phải có PM cấp, môi trường/scope được xác minh; nếu nhiều agent ghi thì worktree riêng và khóa atomic, cùng-file/shared contract đợi theo thứ tự. Định danh người viết tài liệu và nguồn, không mô tả agent ảo thành agent đã chạy. |

Agent 05 cập nhật docs/ và handoff/ theo phạm vi được giao sau khi thu report, Agent 00 là người duy nhất quyết định status/release/lock. Report này chỉ là đề xuất cập nhật; không trực tiếp cập nhật file nền V2.

## 5. Kết quả test và gate

| Test | PC develop | Mobile feature/mobile | Bằng chứng |
|---|---|---|---|
| Audit nguồn V2 + changelog + delta hotfix | PASS | PASS | Kiểm tra tĩnh của Agent05 |
| Audio regression | PASS 36/36 | PASS 36/36 | Agent04 rerun độc lập, mock |
| Settings/layout regression | PASS 13/13 | PASS 19/19 | Agent04 chuyển tiếp xác nhận Agent01; changelog và lượt trước |
| Rescue/charge regression | PASS 30/30 | PASS 30/30 | Agent02 rerun độc lập, module/mô phỏng input & snapshot |
| Tổng 3 bộ hotfix | PASS 79/79 | PASS 85/85 | 164/164; không cộng hai lần lượt chạy lại |
| Bổ sung kiểm renderGuest | PASS 5/5 | PASS 5/5 | Agent02 mock thực thi hàm trích từ game; độc lập ngoài 164 ca chuẩn. Tổng LOG 70/70. |
| J-depth/preview/trajectory | PASS 648/648 (lượt trước) | NOT RUN trong bằng chứng đang có | Báo cáo tích hợp trước, không nhận là Agent05 rerun |
| HTTP home / module byte-match | PASS (lượt deploy trước) | PASS (lượt deploy trước) | PM đã xác minh Render live đúng SHA và file thực |
| Safari iPhone / Edge thực: audio, slider, intro giật | NOT RUN | NOT RUN | Chờ Product Owner + thiết bị thật |
| Online host/guest thật, RTT/reconnect, dive GLB | NOT RUN | NOT RUN | Chờ 2 thiết bị và cùng Staging |
| Loading model mạng chậm; animation/VFX nâng cấp | NOT RUN | NOT RUN | Ngoài scope, tạo task riêng |

**Kết luận:** đủ evidence tài liệu để PM cập nhật trạng thái Staging QA. Không đủ evidence để dán PASS cho trải nghiệm ingame/thiết bị thật; không Ready for Release. Không deploy trong V3-DRY.

## 6. Handoff cho lượt sau

1. PM xác minh HEAD, Staging SHA và quyền thao tác mới; đối chiếu report per-agent, giữ nguyên Production.
2. Agent01 + Agent04 thống nhất checklist QA thực: vào 3 trận Safari/Edge, BGM menu→fight, toggle và slider 0/30/100%, SFX/voice/crowd, foreground/background, gesture unlock, lỗi OGG decode. Chấm từng thiết bị PASS/FAIL/NOT RUN.
3. Agent02 + Agent03 kiểm thử rescue host/guest Online và Offline theo cùng điều kiện, cùng version; tách logic/collision vs pose, trải nghiệm mạng chậm và reconnect. Quay bằng chứng.
4. Agent03 + Agent01 đề xuất task loading model/asset riêng, có brief và tiêu chí network fail. Không tự sửa gameplay hoặc bổ sung VFX.
5. Agent05 khi được cấp quyền ghi cập nhật docs và handoff để bất kỳ ChatGPT/Codex/Antigravity đọc được; trạng thái dùng chung do PM duy trì. Mỗi người chỉ sửa file báo cáo của chính mình, hoặc tạo file report mới theo task/run-id, tránh ghi đồng thời.
6. Agent00 review, cập nhật backlog/lock/release. Chỉ Production nếu Product Owner duyệt đúng candidate SHA sau QA.

Kết quả hành động: đã ghi riêng report này; không có thao tác chỉnh source/repo/Render.
