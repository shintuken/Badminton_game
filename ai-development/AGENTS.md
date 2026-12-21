# Shuttle Legends · AI Development Framework V3

## V3.1 — vận hành xuyên nền tảng (22/12/2026)
Đọc [bootstrap](../AGENTS.md) và [hướng dẫn](v31/GUIDE.md). Sáu cấu hình Codex và sáu Antigravity kế thừa các vai trò V3. Nhánh chuẩn vẫn là `docs/ai-framework-v3`. Cần đọc SHA hiện tại, state V3.1 và backlog V3 trước khi nhận task. Các bản ghi cũ là lịch sử. V3.1 dùng lock hợp tác toàn cục, Git non-fast-forward rejection, không phải ACL và không cấp quyền game. Các Agent chỉ được thực hiện đúng quyền của người dùng và nền tảng. PM đối chiếu ngoài luồng trước cấp khóa. Không sửa game hay deploy trong rollout V3.1.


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


Bắt đầu ở đây khi tiếp nhận dự án trên bất kỳ công cụ nào. Giữ nguyên cấu trúc thư mục. Nếu công cụ không tự đọc hướng dẫn, dùng [lời nhắc tiếp nhận](handoff/AI_HANDOFF.md). Markdown không tự chạy agent, đồng bộ các bản sao hoặc khóa tài nguyên.

## Đọc theo nhiệm vụ

1. Phiên mới đọc [bối cảnh](PROJECT_CONTEXT.md), [trạng thái](PROJECT_STATE.md) và [bàn giao](handoff/AI_HANDOFF.md). Xác nhận đang dùng bản mới nhất và quyền thực tế. Nếu chỉ có bản ZIP, có thể phân tích và xuất đề xuất riêng.
2. Đọc đúng file vai trò bên dưới. Đối chiếu [hàng đợi](management/MASTER_BACKLOG.md), [sổ khóa](management/AGENT_LOCK.md) và [quyết định](management/DECISION_LOG.md) liên quan. Chỉ mở tài liệu chuyên môn cần cho task.
3. Khi có mâu thuẫn, nêu rõ từng nguồn, SHA và thời điểm. Product Owner quyết định thiết kế. Code theo SHA cho biết cách triển khai. Test trên bản chạy cho biết hành vi quan sát được. Không tự thay thế nguồn này bằng nguồn khác.

## Quy tắc hiện hành (V3)
Product Owner yêu cầu các Agent chuyên môn **thực thi và giao tiếp thật**, mỗi Agent một task/phạm vi; PM điều phối, không tự làm toàn bộ rồi chia tên vai trò. Trước khi bắt đầu đọc [AGENT_PROTOCOL.md](AGENT_PROTOCOL.md), [SESSION_LOG.md](management/SESSION_LOG.md) và [PROJECT_STATE.md](PROJECT_STATE.md). V3 có hiệu lực trong artifact này, các mục audit V2 bên dưới là lịch sử; các file Markdown không tự chạy Agent.

- **Sync Task:** PM chia việc, chọn owner/reviewer, xác minh trạng thái và khóa, cấp brief [Sync Task](handoff/SYNC_TASK.md), khởi chạy Agent thực sự nếu có runtime. Agent báo ACK. READ_ONLY có thể song song; ghi code mặc định tuần tự hoặc worktree cô lập đã kiểm chứng. Khi platform không có runtime, BLOCKED/MANUAL HANDOFF; không mô phỏng thành thực thi thật.
- **Sync Report:** mỗi Agent tự ghi file report riêng và gửi 05 + PM, lưu hội thoại thực tế, source SHA, file/diff, test và next step theo [Sync Report](handoff/SYNC_REPORT.md). 05 cập nhật docs/handoff; PM cập nhật backlog/lock/release/session state. Đọc bản mới nhất trước khi tiếp tục. Không ghi đè báo cáo người khác.
- Không merge/push/deploy nếu chưa có quyền. Mỗi commit code kèm Markdown, không force-push. Production chỉ sau lời duyệt riêng gắn candidate SHA, QA đạt.

## Danh mục

- [Shuttle Legends · Bối cảnh](PROJECT_CONTEXT.md)
- [Trạng thái bàn giao · 21/12/2026](PROJECT_STATE.md)
- [Agent 00 — Project Manager / Release Manager](agents/00_PROJECT_MANAGER.md)
- [Agent 01 — Fix Bug](agents/01_FIX_BUG.md)
- [Agent 02 — Update Logic](agents/02_UPDATE_LOGIC.md)
- [Agent 03 — Update Visual](agents/03_UPDATE_VISUAL.md)
- [Agent 04 — Update Sound](agents/04_UPDATE_SOUND.md)
- [05 · Quản lý tài liệu](agents/05_DOCUMENTATION.md)
- [Chuyển động và hiệu ứng](docs/ANIMATION_VFX.md)
- [Định hướng mỹ thuật](docs/ART_DIRECTION.md)
- [Thiết kế âm thanh](docs/AUDIO_DESIGN.md)
- [Cấu hình cân bằng](docs/BALANCE_CONFIG.md)
- [Kỹ năng nhân vật](docs/CHARACTER_SKILLS.md)
- [Triển khai](docs/DEPLOYMENT.md)
- [Cơ chế thi đấu](docs/GAMEPLAY_LOGIC.md)
- [Thiết kế trò chơi](docs/GAME_DESIGN.md)
- [Kiểm thử](docs/QA_CHECKLIST.md)
- [Chạy trên máy cá nhân](docs/SETUP_LOCAL.md)
- [Kiến trúc kỹ thuật](docs/TECHNICAL_ARCHITECTURE.md)
- [Giao diện](docs/UI_UX.md)
- [Bàn giao sang phiên mới](handoff/AI_HANDOFF.md)
- [Lịch sử tài liệu](handoff/CHANGELOG.md)
- [Vấn đề đang theo dõi](handoff/KNOWN_ISSUES.md)
- [AGENT_LOCK — Sổ cấp quyền xử lý và chống conflict](management/AGENT_LOCK.md)
- [Quyết định sản phẩm và quy trình](management/DECISION_LOG.md)
- [MASTER_BACKLOG — Hàng đợi công việc Shuttle Legends](management/MASTER_BACKLOG.md)
- [RELEASE_LOG — Quản lý phiên bản, Staging và Production](management/RELEASE_LOG.md)
- [Lộ trình dự kiến](management/ROADMAP.md)
- [Báo cáo thực thi](templates/EXECUTION_REPORT.md)
- [Bản ứng viên](templates/RELEASE_TEMPLATE.md)
- [Mẫu đặc tả chi tiết (copy khi tạo task)](templates/TASK_TEMPLATE.md)

## Báo cáo lịch sử LOG review / PM-001

- [Báo cáo và giới hạn dry-run](reports/AGENT_00_REPORT.md)
- [Phân tích chi tiết Logic](reports/AGENT_02_REPORT.md)

Mọi task T-* trong reports/fixture chỉ là giả lập. Dùng hàng đợi management/MASTER_BACKLOG.md cho task thật. Không trao quyền code hoặc deploy dựa vào fixture.


## V3 — đường dẫn vận hành hiện hành
- [Giao thức Multi-Agent](AGENT_PROTOCOL.md)
- [Nhật ký phiên thật](management/SESSION_LOG.md)
- [Sync Task](handoff/SYNC_TASK.md)
- [Sync Report](handoff/SYNC_REPORT.md)
- [PM report](reports/V3-DRY/00_PROJECT_MANAGER.md)
- [Fix Bug](reports/V3-DRY/01_FIX_BUG.md)
- [Update Logic](reports/V3-DRY/02_UPDATE_LOGIC.md)
- [Update Visual](reports/V3-DRY/03_UPDATE_VISUAL.md)
- [Update Sound](reports/V3-DRY/04_UPDATE_SOUND.md)
- [Documentation](reports/V3-DRY/05_DOCUMENTATION.md)
