# Agent 03 — Update Visual | Audit Framework V3.1

- Task: FRAMEWORK-V31-AUDIT-VISUAL (review triển khai framework, không phải task game).
- Owner: Agent 03 — Update Visual.
- Runtime ACTUAL: subagent ChatGPT `/root/visual_review` được PM gọi độc lập.
- Target: FRAMEWORK_ONLY; đối chiếu đủ bốn target game, không nhận quyền ghi game.
- Permission: READ_ONLY đối với game; chỉ ghi báo cáo riêng này trong candidate Framework.
- Candidate audit: workspace `v31/`, trước commit PM; không giả định SHA candidate cuối hoặc runtime live.
- Ngày: 22/12/2026 (GMT+7).

## Kiểm tra cấu hình và tác động

Đọc trực tiếp ba file `AGENTS.md`, `.codex/agents/sl_update_visual.toml`, `.agents/agents/sl_update_visual.md`; đọc script `ai-development/v31/scripts/install-bootstrap.mjs`. Cấu hình hai nền tảng trao đúng chuyên môn UI/UX, camera, loading, model, animation và VFX; giới hạn không sửa hitbox, luật gameplay hoặc audio. Agent phải xác minh target, lock, phạm vi, bàn giao contract giữa Logic/Sound, không push game hoặc deploy. PASS (static review), không đồng nghĩa đã chạy hai client AI.

| Target | Nhánh đối chiếu | Nguồn chính / route | Tác động dự kiến của V3.1 | Kiểm thử game trực tiếp |
|---|---|---|---|---|
| PROD-PC (Main PC) | main | dist/pc/game.mjs; /pc/ | Không đổi UI/model/VFX | NOT RUN |
| PROD-MOBILE (Main Mobile) | main | dist/game.mjs; /mobile/ | Không đổi UI/model/VFX; chung nhánh với PC | NOT RUN |
| STG-PC (Staging PC) | develop | dist/game.mjs; / | Không đổi UI/model/VFX | NOT RUN |
| STG-MOBILE (Staging Mobile) | feature/mobile | dist/game.mjs; / | Không đổi UI/model/VFX | NOT RUN |

SHA baseline GitHub đã được PM xác minh và có tại PROJECT_STATE.md/biên bản PM; phiên review này sử dụng local fixture, không xác minh live HEAD lần thứ hai.

## Kiểm thử độc lập

Test: PASS (4/4 target, kiểm thử Git thực thi trực tiếp trên fixture local; mô phỏng kho game/Git server thật, không phải test trực tiếp GitHub, Codex/Antigravity hay giao diện game).

- Tạo bare Git repository tạm với ba ref game tương ứng, một ref docs/ai-framework-v3 chứa candidate framework. Fixture có `dist/pc/game.mjs`, `dist/game.mjs`, `dist/model.asset`, `dist/style.css`.
- Clone riêng từng target và chạy `node ai-development/v31/scripts/install-bootstrap.mjs --repo <clone> --target <ID>` rồi lệnh thêm `--apply`.
- So sánh bytes của tất cả file fixture dist trước/sau; kiểm tra `git rev-parse HEAD`, `git diff --cached --name-only`, `git show-ref` trên bare remote.
- Kết quả: dry run sạch; apply tạo 16 file bootstrap/config/script (không ghi file dist); HEAD mỗi clone không đổi; index sạch; mọi ref bare remote không đổi.

```text
PROD-PC PASS 16 bootstrap files; original visual fixture bytes unchanged; no stage/commit
PROD-MOBILE PASS 16 bootstrap files; original visual fixture bytes unchanged; no stage/commit
STG-PC PASS 16 bootstrap files; original visual fixture bytes unchanged; no stage/commit
STG-MOBILE PASS 16 bootstrap files; original visual fixture bytes unchanged; no stage/commit
All bare remote refs unchanged: PASS
```

Môi trường Node/Git chạy trong workspace ChatGPT; các kho tạm đã được tự dọn sau test.

## Giới hạn và đề xuất

- Không có kiểm thử trực tiếp iPhone, Edge hoặc video ingame; không tuyên bố đã fix giật viewport, loading model, animation hay VFX. Các task visual trước đây giữ nguyên trạng thái, không thuộc rollout này.
- Installer từ chối checkout dirty; sau khi apply lần đầu, file bootstrap untracked có thể khiến lần chạy thứ hai bị chặn. Đây là bảo vệ công việc người dùng; dùng clone/worktree sạch khác hoặc đối chiếu từng file trước khi gỡ/cập nhật. Không tự xóa/stage hàng loạt.
- Bootstrap local cần đọc nguồn tài liệu canonical đã fetch; file guide/role Markdown không có trong game clone nếu chỉ copy config bootstrap. Không coi link relative thiếu file là đã đọc tài liệu; thực hiện `git show` từ ref chuẩn.
- Khôi phục: không có thay đổi game/deploy để rollback. Nếu uninstall local, chỉ gỡ file bootstrap do installer tạo sau khi đối chiếu nội dung và đảm bảo không phải file của người dùng.
- Phạm vi ghi: chỉ `ai-development/v31/reports/03_VISUAL.md`; không chỉnh sửa file game, không commit/push/deploy từ Agent 03.

Handoff: Agent 00 PM và Agent 05 Documentation đã được gửi tin nhắn trực tiếp về kết quả PASS fixture và giới hạn cần nêu trong guide. PM có trách nhiệm kiểm tra candidate cuối, Render auto-deploy và SHA GitHub trước quyết định commit.
