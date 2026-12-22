# Trạng thái bàn giao hiện hành — Framework V3

## V3.1 Lean & `LOG-003-REVERT` (22/12/2026)
- **V3.1 Lean:** Product Owner (Thanh) duyệt quy trình phân tầng Agent (Tier 1: 1 Agent mặc định; Tier 2: 2 Agent thực thi + QA/Review; Tier 3: 3–6 Agent cho tính năng/release lớn). Đã xác nhận Antigravity chạy thực tế 6 subagent độc lập (`V31-BOOT-20261222`).
- **`LOG-003-REVERT` (Hoàn tác giao cầu PA1 trên Staging):**
  - STG-PC `develop` → `b5d35d5bf0ca3bbf84983903d97d48cd97fd7769` (backup PA1: `backup/pre-pa1-revert-20261222-pc` = `1b21cc4e7ce1f1c628b873db5400f7b6534a5674`).
  - STG-MOBILE `feature/mobile` → `64ea37da6b159f13a9eb50010dee8fea34b7c5cb` (backup PA1: `backup/pre-pa1-revert-20261222-mobile` = `4f4dec53399a5f6f748b3d963b2b46cce47baf64`).
  - Mã nguồn trong `dist/` trên cả hai nhánh Staging khớp byte với baseline `AV-DIVE` (`f694167` / `15f4c33`). Main vẫn giữ `2f843841f983ec230ded43e0d02b411219fc19c8` (chưa chứa `AV-DIVE`, chưa có PA1).
  - Cross-platform PC ↔ Mobile root cause ghi nhận: PC Host lọc `axis = value===1||value===-1?value:0` làm mất hướng joystick thập phân từ Mobile Guest; Mobile đã có `Number.isFinite(value)?clamp(value,-1,1):0`. Đang chờ PO quyết định triển khai hoặc tạm hoãn.
  - QA thiết bị thật & Render live SHA sau `LOG-003-REVERT`: `NOT RUN`.

## LOG-003 — Giao cầu PA1 (22/12/2026 — ĐÃ HOÀN TÁC trên Staging)
- Thanh duyệt PA1: người giao đứng yên và ngắm ngang, người nhận tự do di chuyển **trong ô chéo hợp lệ**, mở khóa cả sân ngay khi phát cầu. Chẵn phải, lẻ trái, giữ/thả tích lực 0,8s, tự giới hạn quỹ đạo hợp lệ. Không sửa Main.
- Đã hoàn tác bởi `LOG-003-REVERT` về gameplay trước PA1 (giữ tại 2 backup refs nêu trên).
- [PM report](reports/LOG-003/00_PM.md), báo cáo riêng 01/02/03/05 bên cạnh. Agent 04 không cần sửa âm thanh.


## V3.1 — Cross-Platform Agent Sync
Thêm bootstrap local, 12 cấu hình agent, CLI Sync Framework/Task/Report, validator Markdown và fixture kiểm thử. [Hướng dẫn](v31/GUIDE.md), [PM report](v31/reports/00_PM.md). State kỹ thuật mới tại [LOCK.json](v31/state/LOCK.json); lock trống chỉ nghĩa chưa có lock V3.1, không chứng minh không có writer ngoài luồng. MASTER_BACKLOG V3 vẫn là nguồn task nghiệp vụ, PM/05 đối chiếu thủ công với state V3.1; không chuyển trạng thái task cũ tự động.
Render bật auto-deploy cho main, develop và feature/mobile. Giữ nguyên ba refs game; cài bootstrap local có kiểm tra, không commit/push nhánh game. Không đổi nhãn game hoặc deployment. QA gameplay/device vẫn giữ tình trạng cũ.


## Bốn target bắt buộc — xác minh GitHub và cấu hình service 22/12/2026 (GMT+7)
| Target | Nhánh | Version nhãn | Source game | SHA HEAD | URL |
|---|---|---|---|---|---|
| PROD-PC (Main PC) | main | 4.11.4 | dist/pc/game.mjs | 2f843841f983ec230ded43e0d02b411219fc19c8 | https://shuttle-legends-play.onrender.com/pc/ |
| PROD-MOBILE (Main Mobile) | main | 5.1.3 | dist/game.mjs | 2f843841f983ec230ded43e0d02b411219fc19c8 | https://shuttle-legends-play.onrender.com/mobile/ |
| STG-PC (Staging PC) | develop | 4.11.4 | dist/game.mjs | b5d35d5bf0ca3bbf84983903d97d48cd97fd7769 | https://badminton-game-k17c.onrender.com/ |
| STG-MOBILE (Staging Mobile) | feature/mobile | 5.1.3 | dist/game.mjs | 64ea37da6b159f13a9eb50010dee8fea34b7c5cb | https://badminton-game-mobile-staging.onrender.com/ |

Hai bản Main cùng branch/service/SHA nhưng entry và override khác nhau; PC override game.mjs và arena3d.mjs, các module khác dùng chung dist. Root Production tự detect; dùng route tường minh để QA. Hai Staging là service riêng. SHA trên là HEAD đã kiểm tra, không mặc định đồng nghĩa bản runtime live. Không bump nhãn game vì chỉ đồng bộ docs.

**Quy định bắt buộc:** mỗi task và report ghi TARGET (một hoặc nhiều ID trong bốn target), branch + SHA, source/route, quyền, impacted/unaffected/N/A, QA từng target. Nếu người dùng không rõ target, hỏi Product Owner trước khi sửa code hoặc deploy. Không tự mở rộng qua target khác. Mọi thay đổi shared module hoặc main cần đánh giá ảnh hưởng cả Main PC và Main Mobile; deploy main là deploy chung, không được gọi là deploy riêng PC/Mobile. Production cần approval đúng candidate và scope, không tự merge Staging sang main. Chỉ PM cập nhật master state và phối hợp Agent 05. Nhánh `docs/ai-framework-v3` dùng cho hồ sơ Markdown chung, không phải nhánh game, không gắn Render; không merge vào nhánh game chỉ vì đồng bộ tài liệu.

[Audit mapping](reports/GITHUB-AUDIT-20261222/02_UPDATE_LOGIC.md)

> Phần lịch sử dưới đây được giữ để đối chiếu; quy định và mapping mới nhất ở trên có ưu tiên.

**Lần cập nhật: 21/12/2026** · PM quản lý; không phải phiên bản game.
- Product Owner yêu cầu multi-agent thực thi thật; PM khởi chạy 5 Agent chuyên môn độc lập trong V3-DRY. Đã nhận report và trao đổi liên Agent (xem [Session Log](management/SESSION_LOG.md)).
- Last known deploy đã xác minh lượt trước: PC Staging develop `f694167254690dbf826916d3123c4b4a48750e38`; Mobile feature/mobile `15f4c3347ae006c3b1c70a4831d291cf4849c501`; Production main `2f843841f983ec230ded43e0d02b411219fc19c8` giữ nguyên.
- URL: [PC](https://badminton-game-k17c.onrender.com/) · [Mobile](https://badminton-game-mobile-staging.onrender.com/) · [Production](https://shuttle-legends-play.onrender.com/). Lượt V3 không recheck runtime; xác minh lại trước thao tác tiếp.
- AV-DIVE: Staging QA; mock/fixture PASS, device Safari/Edge + online 2 máy NOT RUN. Model loading chưa fix, lunge animation và VFX còn backlog. Production cần Product Owner duyệt SHA sau QA.
- V3-DRY: Review tài liệu; không thay đổi code/repo/deploy. Code lock UNINITIALIZED; chưa chọn kho trạng thái chung xuyên AI hoặc kiểm tra writer ngoài luồng.
- Điểm tiếp nhận: đọc AGENTS.md, AGENT_PROTOCOL.md, SESSION_LOG, BACKLOG, LOCK, RELEASE_LOG, report Agent mới nhất. Khi công cụ cho phép, spawn Agent thật; nếu không, MANUAL HANDOFF/BLOCKED, không để một Agent làm toàn bộ.

## Lịch sử V2 (không dùng làm trạng thái hiện hành)

# Trạng thái bàn giao · 21/12/2026

PM quản lý. V2 là phiên bản tài liệu. Phiên bản game, SHA main, tác vụ ngoài luồng và trạng thái deploy chưa xác minh. Chưa chọn nơi lưu chung có quyền ghi cho mọi AI.

- Backlog mới chưa nhập task thật. Sổ khóa UNINITIALIZED.
- Chưa cấp quyền ghi code hoặc deploy trong lần tạo tài liệu.
- Bước tiếp theo là thử tiếp nhận chỉ đọc theo [hướng dẫn](handoff/AI_HANDOFF.md).

Khi cập nhật, ghi thời điểm, người ghi, bản tài liệu gốc, SHA từng môi trường, task đang mở, phiên giữ khóa, điểm dừng và liên kết bằng chứng. Đối chiếu lại sổ quản lý trước khi tiếp tục.


## DOC-001 · 21/12/2026 · Chờ review

Agent 05 đã đối chiếu 12 tài liệu với develop tại `c0bc370b477e16810579e2792357382e8ff83c80`. Chỉ đọc 28 tệp nguồn, cấu hình và hướng dẫn được liệt kê bên dưới. Chưa kiểm kê toàn bộ cây repo, nhánh Mobile, asset nhị phân hoặc Render. Không chạy test, không sửa game. Mọi kết quả runtime là NOT RUN.

| Nội dung | Kết luận | Bước tiếp theo |
|---|---|---|
| README V4.7.0 và package 4.11.4 | Lệch nhãn | PM xác định nhãn phát hành theo SHA |
| README H/J/K và mặc định J/K/L | Lệch | Đối chiếu hướng dẫn với hồ sơ sạch |
| J gộp phông và bỏ nhỏ | Khác yêu cầu rollback D02 trước đây | Product Owner xác nhận quyết định mới nhất trước khi đổi gameplay |
| Dash 1 lượt, hồi 2,5 giây | Khớp README và cấu hình gốc | Kiểm tra override offline |
| RescueMatch offline và Match online | Khác lớp mặc định | QA hai chế độ riêng |
| Tên dịch vụ và build Render | Lệch giữa YAML và tài liệu | Kiểm tra dịch vụ thật ở lượt tiếp theo |

## Cập nhật LOG-001/002 — PM-001

Develop đã đọc tại `c0bc370b477e16810579e2792357382e8ff83c80` (package 4.11.4). LOG-001 và LOG-002 đã phân tích, PM-001 dry-run 6 vai trò hoàn tất, chờ review. Bản chạy/Staging/Production/Mobile chưa xác minh. Lock UNINITIALIZED; không có quyền sửa code/deploy. Đọc [báo cáo PM](reports/AGENT_00_REPORT.md) và [báo cáo Logic](reports/AGENT_02_REPORT.md). Không dùng lịch sử D02 tự rollback; chưa có scope triển khai. Gộp URL PC/Mobile vẫn tạm hoãn.
