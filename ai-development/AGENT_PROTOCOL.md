# Shuttle Legends — Quy trình Multi-Agent V3

## Bốn target bắt buộc — xác minh GitHub và cấu hình service 22/12/2026 (GMT+7)
| Target | Nhánh | Version nhãn | Source game | SHA HEAD | URL |
|---|---|---|---|---|---|
| PROD-PC (Main PC) | main | 4.11.4 | dist/pc/game.mjs | 2f843841f983ec230ded43e0d02b411219fc19c8 | https://shuttle-legends-play.onrender.com/pc/ |
| PROD-MOBILE (Main Mobile) | main | 5.1.3 | dist/game.mjs | 2f843841f983ec230ded43e0d02b411219fc19c8 | https://shuttle-legends-play.onrender.com/mobile/ |
| STG-PC (Staging PC) | develop | 4.11.4 | dist/game.mjs | f694167254690dbf826916d3123c4b4a48750e38 | https://badminton-game-k17c.onrender.com/ |
| STG-MOBILE (Staging Mobile) | feature/mobile | 5.1.3 | dist/game.mjs | 15f4c3347ae006c3b1c70a4831d291cf4849c501 | https://badminton-game-mobile-staging.onrender.com/ |

Hai bản Main cùng branch/service/SHA nhưng entry và override khác nhau; PC override game.mjs và arena3d.mjs, các module khác dùng chung dist. Root Production tự detect; dùng route tường minh để QA. Hai Staging là service riêng. SHA trên là HEAD đã kiểm tra, không mặc định đồng nghĩa bản runtime live. Không bump nhãn game vì chỉ đồng bộ docs.

**Quy định bắt buộc:** mỗi task và report ghi TARGET (một hoặc nhiều ID trong bốn target), branch + SHA, source/route, quyền, impacted/unaffected/N/A, QA từng target. Nếu người dùng không rõ target, hỏi Product Owner trước khi sửa code hoặc deploy. Không tự mở rộng qua target khác. Mọi thay đổi shared module hoặc main cần đánh giá ảnh hưởng cả Main PC và Main Mobile; deploy main là deploy chung, không được gọi là deploy riêng PC/Mobile. Production cần approval đúng candidate và scope, không tự merge Staging sang main. Chỉ PM cập nhật master state và phối hợp Agent 05. Nhánh `docs/ai-framework-v3` dùng cho hồ sơ Markdown chung, không phải nhánh game, không gắn Render; không merge vào nhánh game chỉ vì đồng bộ tài liệu.

[Audit mapping](reports/GITHUB-AUDIT-20261222/02_UPDATE_LOGIC.md)

> Phần lịch sử dưới đây được giữ để đối chiếu; quy định và mapping mới nhất ở trên có ưu tiên.


## Mục tiêu bắt buộc
Product Owner chỉ giao yêu cầu tại chat Tổng. PM tách task, khởi chạy đúng Agent chuyên môn, yêu cầu chúng trao đổi trực tiếp, nhận kết quả và kiểm soát tích hợp. Một Agent không làm toàn bộ dự án rồi gắn nhãn các vai trò khác. Một task có đúng một chủ trì; người review phải là phiên thực thi khác với người làm nếu có thể.

## 1. Ma trận sở hữu

| Agent | Chủ trì | Không tự ý can thiệp | File nhật ký |
|---|---|---|---|
| 00 — Project Manager | Tiếp nhận, phân công, dependency, lock, tích hợp, release | Không làm thay chuyên môn; không tự duyệt Production | reports/AGENT_00_REPORT.md |
| 01 — Fix Bug | Tái hiện lỗi, nguyên nhân gốc, ổn định, regression | Không tự đổi cân bằng/asset | reports/AGENT_01_REPORT.md |
| 02 — Update Logic | Engine, AI, control, charge, skill, Online | Không tự đổi render/âm thanh ngoài contract | reports/AGENT_02_REPORT.md |
| 03 — Update Visual | UI, model, animation, VFX, loading asset | Không đổi luật gameplay | reports/AGENT_03_REPORT.md |
| 04 — Update Sound | BGM/SFX/voice, mixer, trigger, gain | Không tự đổi engine/UI ngoài contract | reports/AGENT_04_REPORT.md |
| 05 — Documentation | Đối chiếu source SHA, tài liệu kỹ thuật, changelog, handoff | Không sửa code game, không tự ký QA/release | reports/AGENT_05_REPORT.md |

Phân quyền theo task và file cụ thể, không chỉ tên thư mục. Ví dụ dist/game.mjs là vùng chia sẻ: Bug, Logic, Visual và Sound có thể cùng cần file này. PM phải tách phần thay đổi hoặc xếp thứ tự, không giao quyền ghi trùng.

## 2. Sync Task — PM là đầu mối

1. Đọc AGENTS.md, PROJECT_STATE.md, MASTER_BACKLOG.md, AGENT_LOCK.md, DECISION_LOG.md, report mới nhất và handoff.
2. Kiểm tra quyền thực tế, repo/branch/HEAD, thay đổi chưa commit và Render branch mapping nếu có tích hợp. Nếu chỉ phân tích, không ghi code hoặc deploy.
3. Tạo ID task, mô tả mục tiêu, tiêu chí nghiệm thu, owner, reviewer, phạm vi file, dependency, baseline SHA, mức quyền (READ_ONLY / PATCH_LOCAL / PUSH_STAGING / DEPLOY_STAGING; Production riêng).
4. Khởi chạy các Agent thật bằng công cụ của nền tảng; lưu runtime/session ID do công cụ trả, không tự đặt ID thực thi. Agent ACK đúng phạm vi/phiên, báo BLOCKED nếu thiếu dữ liệu/quyền. Task không liên quan: N/A; không tạo báo cáo giả để đủ 6 Agent.
5. Các Agent đọc song song. Mặc định chỉ một Agent ghi vào một checkout code tại một thời điểm. Có thể làm patch song song trên worktree/branch biệt lập, cùng baseline đã kiểm tra và phạm vi không trùng, nếu PM xác minh cơ chế cô lập/khóa thật; nếu không, tuần tự. Không chạy hai Agent ghi một file/shared worktree.
6. Agent trao đổi trực tiếp theo mẫu dưới, ghi câu hỏi, câu trả lời, contract hoặc bất đồng. Ngay khi phát sinh ảnh hưởng ngoài phạm vi, dừng phần liên quan, báo PM; không tự ý chạm code của người khác.
7. Agent thực thi, tự test, lưu diff/commit dự kiến và bằng chứng; nêu PASS/FAIL/NOT RUN/N/A. Reviewer độc lập kiểm tra lại các tình huống quan trọng, đối chiếu diff và contract.
8. Agent ghi Sync Report vào file riêng, append theo task; gửi Agent 05 và PM. Không ghi master backlog/lock/release log. Agent 05 dựa vào báo cáo + source thật để cập nhật docs và handoff; không tự coi đề xuất là code hiện tại.
9. PM đọc đủ report, giải quyết conflict, ghi file quản lý và release gate; khi được duyệt, tích hợp đúng thứ tự, chạy regression trên candidate cuối, kiểm tra deploy live đúng SHA. Production chỉ khi Product Owner duyệt SHA ứng viên cụ thể sau QA.

## 3. Giao tiếp trực tiếp (Agent-Message)

Mỗi tin nhắn có task ID, Agent gửi/nhận, runtime session ID nếu có, loại ASK/ACK/CONTRACT/BLOCKER/REVIEW/RESULT, phạm vi/nguồn và nội dung. Người nhận trả lời nêu chấp nhận, đề xuất sửa hoặc blocker. Agent ghi vào nhật ký phần Trao đổi liên Agent (không dựng hội thoại). PM ghi quyết định tại SESSION_LOG.md hoặc DECISION_LOG.md; có thể chuyển tiếp qua file riêng khi runtime không hỗ trợ nhắn trực tiếp. Không gán trạng thái ACK nếu chưa nhận phản hồi thật.

Các contract bắt buộc khi liên lĩnh vực:
- Logic ↔ Visual: event/payload/snapshot, state reset/recovery, animation một lần, không thay hitbox.
- Logic ↔ Sound: event, trigger/priority, không double SFX, Online relay.
- Fix Bug ↔ Visual: viewport, resize, loading/screen-state, touch.
- Fix Bug ↔ Sound: Settings → preferences → mixer, volume 0, touch range, gesture unlock.
- Mọi Agent → Documentation: SHA, thay đổi, test, rủi ro, điểm dừng; Documentation trả câu hỏi về bằng chứng còn thiếu.

## 4. Sync Report — bộ nhớ liên tục

Sau mỗi task (kể cả FAIL/BLOCKED), Agent bắt buộc lưu report theo templates/EXECUTION_REPORT.md và bổ sung vào reports/AGENT_XX_REPORT.md với các trường:
- Date/time, Task ID, runtime ID thực tế, owner, reviewer.
- Baseline/branch và source evidence; scope đã làm / không làm.
- Các tin trao đổi thực tế, contract đã thống nhất hoặc chưa thống nhất.
- File/diff/commit, lệnh test và kết quả, thiết bị/trình duyệt; phân biệt mock với E2E.
- Rủi ro, lỗi chưa xử lý, rollback, next step; nơi lưu report/diff.
- Trạng thái của task; quyền còn giữ; người tiếp nhận. Nếu không thể ghi, trả nội dung report và báo PM trạng thái SYNC_PENDING, không tuyên bố đã lưu.

Agent 05 cập nhật tài liệu theo SHA sau khi nhận kết quả; PM cập nhật PROJECT_STATE.md, MASTER_BACKLOG.md, AGENT_LOCK.md, RELEASE_LOG.md, SESSION_LOG.md. Ghi tiếp lịch sử, không xóa kết quả cũ. Người mở phiên mới đọc lại file mới nhất thay vì dựa vào trí nhớ hội thoại. Nếu không có nơi lưu chung, trao đổi artifact phiên và đồng bộ một người ghi; không cam kết ChatGPT/Codex/Antigravity tự chia sẻ trí nhớ.

## 5. Chống conflict và kiểm tra minh bạch

- Trước khi cấp quyền ghi: baseline + file list + owner + reviewer + worktree + dependency. Shared interface thuộc PM điều phối. Nếu file trùng, xếp lần lượt; agent sau đọc lại baseline sau tích hợp.
- Trước khi bàn giao: lưu patch hoặc commit riêng, test, changelog; agent không tự push nhánh mục tiêu. Kiểm tra diff ngoài scope, không chọn ours/theirs mù quáng.
- PM xác minh nhánh chưa đổi bằng SHA/lease; không force-push; có commit kèm Markdown. Nếu cần tích hợp conflict, hỏi owner/reviewer và ghi quyết định.
- Mỗi phiên tổng báo cáo có bảng Agent → runtime ID → task → kết quả → trạng thái log. Ghi rõ ACTUAL (phiên riêng thật), MANUAL HANDOFF (chat/phiên do người dùng mở), NOT RUN, hoặc SIMULATED (chỉ khi Product Owner cho phép thử quy trình). Không báo ACTUAL khi chỉ phân vai trong một phiên.
- Nếu thiếu công cụ spawn/nhắn tin: ghi BLOCKED hoặc MANUAL HANDOFF, chuẩn bị brief/handoff cho người dùng; không tự làm hết thay Agent. PM vẫn có thể làm phần điều phối của mình.

## 6. Khả năng liên nền tảng

Markdown là giao thức dùng chung, không phải chương trình orchestrator. ChatGPT có thể thực thi V3 trong một phiên có công cụ multi-agent. Codex, Antigravity hoặc nền tảng khác chỉ chạy thật khi có runner/multi-agent tương ứng, quyền đọc/ghi cùng nguồn trạng thái và cơ chế truyền kết quả. Nếu không, sử dụng MANUAL HANDOFF. Không mặc định 6 chat Project tự gửi tin cho nhau hoặc chạy nền.

Bản V3 này là artifact review độc lập. Chưa cài runner bên ngoài, chưa chọn nơi lưu chia sẻ chung dài hạn ngoài bộ file; cần Product Owner chọn trước khi đồng bộ xuyên nhiều AI. Repo game public: không ghi token, PII, cấu hình bí mật, log nhạy cảm vào repo.
