# Shuttle Legends — Bootstrap Cross-Platform Framework V3.1

Đây là chỉ dẫn chung cho ChatGPT, Codex, Antigravity và người làm việc trên repo `shintuken/Badminton_game`. GitHub là nguồn trạng thái chung, không phải bộ nhớ chat. Framework V3.1 không phải code game; nó không tự kích hoạt release.

## 1. Khởi động phiên

1. Xác minh repo và checkout: `git remote -v`, `git status --short --branch`, `git rev-parse HEAD`. Không lấy tên branch mặc định làm bằng chứng target.
2. Fetch **nhánh tài liệu** mà PM đã công bố. Nhánh chuẩn tại V3 là `docs/ai-framework-v3`; phải dùng bản trên GitHub đang được xác nhận là canonical. Ví dụ khi nhánh này đã chứa bản V3.1 được phê duyệt:

   ```bash
   git fetch origin refs/heads/docs/ai-framework-v3:refs/remotes/origin/docs/ai-framework-v3
   git rev-parse origin/docs/ai-framework-v3
   git show origin/docs/ai-framework-v3:ai-development/AGENTS.md
   git show origin/docs/ai-framework-v3:ai-development/AGENT_PROTOCOL.md
   git show origin/docs/ai-framework-v3:ai-development/PROJECT_STATE.md
   git show origin/docs/ai-framework-v3:ai-development/management/MASTER_BACKLOG.md
   git show origin/docs/ai-framework-v3:ai-development/management/AGENT_LOCK.md
   git show origin/docs/ai-framework-v3:ai-development/management/DECISION_LOG.md
   git show origin/docs/ai-framework-v3:ai-development/handoff/AI_HANDOFF.md
   git show origin/docs/ai-framework-v3:ai-development/handoff/SYNC_TASK.md
   git show origin/docs/ai-framework-v3:ai-development/handoff/SYNC_REPORT.md
   ```

   Nếu đang kiểm thử nhánh ứng viên Framework khác, dùng đúng ref do PM cung cấp và không được coi nó là canonical. Nếu fetch thất bại, không dùng bản cache để giữ/cấp lock hoặc ghi report, báo BLOCKED. Chỉ đọc bằng Git; không checkout, merge hoặc cherry-pick nhánh docs vào game chỉ để đọc tài liệu. Kiểm tra SHA và nội dung script từ nguồn đã duyệt trước khi chạy; không pipe công cụ tải mạng vào shell.
3. Đọc vai trò chuẩn tại `ai-development/agents/` trên ref đó và report mới nhất. Chỉ ghi báo cáo của mình; chỉ PM sở hữu cập nhật master state và phối hợp Agent 05. Agent 05 kiểm toán tài liệu.
4. Xác thực quyền thực tế và task/lock trước khi làm; dùng [hướng dẫn Sync V3.1](ai-development/v31/GUIDE.md) trên ref docs (file có thể không nằm trong game checkout). Đọc thêm `ai-development/v31/state/LOCK.json`, `LOCK.md`, `SESSION_LOG.md` trong cùng thư mục state khi V3.1 đã cài. Sổ V3 không tự đồng bộ với state machine V3.1; PM phải đối chiếu thủ công, dừng nếu không nhất quán. Nếu không có công cụ Git hay quyền, dùng MANUAL HANDOFF, ghi BLOCKED hoặc SYNC_PENDING; không tuyên bố đã đồng bộ.

## 2. Bốn target game — xác minh lại SHA theo phiên

| ID | Tên của Thanh | Nhánh | Source chính | Route |
|---|---|---|---|---|
| PROD-PC | Main PC | main | dist/pc/game.mjs | /pc/ |
| PROD-MOBILE | Main Mobile | main | dist/game.mjs | /mobile/ |
| STG-PC | Staging PC | develop | dist/game.mjs | / |
| STG-MOBILE | Staging Mobile | feature/mobile | dist/game.mjs | / |

Hai Main dùng cùng branch/service và một số module chung. Mọi task/report ghi target, branch, baseline/candidate SHA, source/route, quyền và impact/test của cả bốn target. Không rõ version, hỏi Thanh trước khi sửa. Không tự mở rộng phạm vi. Không dùng HEAD của nhánh làm bằng chứng phiên bản live nếu chưa kiểm chứng. Tài liệu V3/V3.1 không cho phép deploy. Không tự merge Staging sang Main; không deploy Production; không push nhánh game nếu không có phê duyệt riêng và kiểm tra Render auto-deploy.

## 3. Sáu Agent — chọn đúng vai trò & vận hành Lean (V3.1 Lean)

| Agent | Tên custom agent | Vai trò chuẩn |
|---|---|---|
| 00 | sl_pm | 00_PROJECT_MANAGER.md |
| 01 | sl_fix_bug | 01_FIX_BUG.md |
| 02 | sl_update_logic | 02_UPDATE_LOGIC.md |
| 03 | sl_update_visual | 03_UPDATE_VISUAL.md |
| 04 | sl_update_sound | 04_UPDATE_SOUND.md |
| 05 | sl_documentation | 05_DOCUMENTATION.md |

**Phân tầng khởi tạo Agent (phê duyệt 22/12/2026 — giảm chi phí token và độ trễ):**
- **Tier 1 — Solo (1 Agent, mặc định):** pull code, kiểm tra SHA/status, đồng bộ docs, tư vấn, hotfix 1–2 file nhỏ.
- **Tier 2 — Pair (2 Agent):** sửa bug/logic/UI/audio quan trọng cần 1 Agent thực thi + 1 Agent QA/Review độc lập.
- **Tier 3 — Full Team (3–6 Agent):** chỉ gọi đúng các vai trò cần thiết khi làm tính năng lớn xuyên mảng hoặc release lớn lên `main`. PM truyền sẵn bảng SHA và phạm vi file để các Agent không lặp đọc cùng bộ tài liệu.

PM điều phối các Agent độc lập thật nếu client hỗ trợ; không giả kết quả đa agent trong một session. Vai trò Codex đặt tại `.codex/agents/*.toml`; Antigravity đặt tại `.agents/agents/*.md`. Các file chỉ là cấu hình dự án, không chạy tự động và không cấp quyền hệ thống. Nếu client chưa khám phá được cấu hình, yêu cầu người dùng xác minh phiên bản/cấu hình workspace hoặc mở phiên riêng theo vai trò (MANUAL HANDOFF). Không tự tin cậy workspace, hạ sandbox hoặc nâng quyền.

## 4. Cổng an toàn

- READ_ONLY mặc định. Chỉ PATCH_LOCAL khi task đã duyệt và đúng lock/phạm vi; PM kiểm tra xung đột trên file/worktree và quyền trước khi thay đổi. READ_ONLY có thể song song; ghi cùng file mặc định tuần tự. Không force push, reset hủy công việc, ghi đè người khác.
- Sau mỗi task: test với bằng chứng; phân biệt ACTUAL, SIMULATED, MANUAL HANDOFF và NOT RUN. Lưu report Markdown riêng và gửi PM + Documentation (Agent 05). Đọc ref mới nhất và so đối SHA trước khi cập nhật; dừng khi xung đột hoặc lock không khớp.
- Commit code yêu cầu cập nhật Markdown theo quy định V3; chạy validator V3.1 trước commit, đối chiếu staged diff và quyền. Hook local không thay thế bảo vệ nhánh trên GitHub.
- Repo công khai: không ghi thông tin bí mật, token, định danh riêng tư, log nhạy cảm. Framework không cấp quyền Render, GitHub hay quyền truy cập của bất kỳ AI nào.
