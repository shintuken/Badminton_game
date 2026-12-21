# Shuttle Legends — Multi-Agent V3
## Báo cáo thực thi thật và quy tắc cố định

**Ngày 21/12/2026 · Framework V3 (không phải version game).** Product Owner yêu cầu mỗi Agent thực thi một nhiệm vụ, giao tiếp với Agent khác, lưu báo cáo Markdown và bàn giao PM. Không sửa source code, GitHub hay deploy trong lượt này.

## 1. Phiên thực thi thật V3-DRY

| Agent | Phiên thực thi thực tế | Nhiệm vụ | Kết quả |
|---|---|---|---|
| 00 Project Manager | Agent-00 | Điều phối, nhận báo cáo, tích hợp quản trị V3 | ACTUAL |
| 01 Fix Bug | Agent-01 | Viewport, cài đặt | 32/32 test mock PASS |
| 02 Update Logic | Agent-02 | Diving, Lunge, charge, Host/Guest | 60/60 regression + 10/10 fixture renderGuest PASS |
| 03 Update Visual | Agent-03 | Banner, loading model, animation | Visual regression PASS hai nhánh; 19/19 fixture mỗi nhánh |
| 04 Update Sound | Agent-04 | BGM, mixer, cài đặt âm thanh | 72/72 test mock PASS |
| 05 Documentation | Agent-05 | Audit, đối chiếu kết luận liên Agent, tài liệu/handoff | ACTUAL |

Không cộng các lần test lại thành các testcase độc nhất mới. QA thiết bị thật vẫn NOT RUN. Từng report gốc nằm trong reports/V3-DRY/ của gói V3.

## 2. Giao tiếp thật
- Fix Bug ↔ Sound: đồng nhất settings, slider, gain bus và mute; touch/gesture Safari cần kiểm.
- Fix Bug ↔ Visual: viewport/banner/resize, phạm vi touch guard; loading model là task riêng.
- Fix Bug ↔ Logic: không chặn input ngoài phạm vi; kiểm recovery/dive, không thay timing.
- Logic ↔ Visual: contract event dive/lunge, snapshot, recovery, animation và hitbox.
- Logic, Visual, Sound ↔ Documentation: truyền kết luận, evidence và giới hạn thiết bị.

## 3. Quy trình áp dụng từ V3
1. Product Owner đưa feedback cho PM. PM chia task, chỉ định owner/reviewer, baseline, phạm vi, quyền, tiêu chí và phụ thuộc.
2. Khởi chạy thật Agent tương ứng; mỗi Agent ACK hoặc BLOCKED. Nếu nền tảng thiếu công cụ điều phối, ghi MANUAL HANDOFF/BLOCKED, không mô phỏng thành thực thi.
3. Agent đọc song song; ghi code chỉ theo checkout/worktree cô lập và lock do PM quản lý. Nếu file trùng (đặc biệt game.mjs), xử lý tuần tự và cập nhật baseline.
4. Agent trao đổi trực tiếp, thống nhất contract, xử lý chuyên môn và tự test. Reviewer độc lập kiểm tra theo tiêu chí.
5. Agent tự ghi file báo cáo Markdown, kèm runtime ID, nguồn SHA, test, diff/commit, trao đổi thật, blocker và next step. Gửi Documentation và PM.
6. Documentation audit và cập nhật docs/handoff theo source thực tế. PM đồng bộ PROJECT_STATE, MASTER_BACKLOG, AGENT_LOCK, RELEASE_LOG, SESSION_LOG.
7. PM tích hợp và regression. Staging khi được phép, Production chỉ khi Product Owner duyệt candidate SHA sau QA.

## 4. Trạng thái game chuyển tiếp
Last known verified từ lượt AV-DIVE trước, không recheck Render trong V3:
- PC Staging: develop f694167254690dbf826916d3123c4b4a48750e38 — https://badminton-game-k17c.onrender.com/
- Mobile Staging: feature/mobile 15f4c3347ae006c3b1c70a4831d291cf4849c501 — https://badminton-game-mobile-staging.onrender.com/
- Production: main 2f843841f983ec230ded43e0d02b411219fc19c8 — giữ nguyên.

AV-DIVE ở Staging QA, chưa Ready for Release. Loading model chưa chờ GLB, Lunge chưa có clip riêng, Safari OGG decode chưa xác nhận. Các task model/animation/VFX không thuộc hotfix trước, cần brief và approval riêng.

## 5. Giới hạn và lưu trữ
Bộ V3 là Markdown dùng chung, không phải orchestrator tự chạy. Agent thực thi thật trong lượt này thông qua khả năng điều phối đang có. 6 chat Project không tự đồng bộ; Codex/Antigravity cần runner tương ứng và cùng kho dữ liệu. Các báo cáo đã được phân tách theo Agent để tiếp nhận qua bất kỳ AI nào; phiên mới phải đọc AGENTS.md và trạng thái mới nhất. Chưa cài adapter bên ngoài, chưa chọn nơi lưu chung dài hạn, chưa thử multi-writer lock trên repo thật. PM không tự sửa GitHub/Production hoặc triển khai runner ngoài phạm vi người dùng duyệt.
