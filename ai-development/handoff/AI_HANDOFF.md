# Bàn giao sang phiên mới

## Tiếp nhận V3.1
Đọc [AGENTS.md](../../AGENTS.md) và [GUIDE](../v31/GUIDE.md); lấy SHA docs mới nhất, chọn đúng target, đọc task, state lock, report trước. Không nhớ ngày/SHA từ chat làm nguồn chuẩn. Nếu chuyển nền tảng, bàn giao Markdown và lock qua Git, agent mới đọc lại trước khi làm; không giả runtime. Không có quyền Git thì báo SYNC_PENDING. Nếu repo ở nhánh game chưa có AGENTS.md, dùng installer local từ clone docs.


## Bốn target bắt buộc — xác minh GitHub và cấu hình service 22/12/2026 (GMT+7)
| Target | Nhánh | Version nhãn | Source game | SHA HEAD | URL |
|---|---|---|---|---|---|
| PROD-PC (Main PC) | main | 4.11.4 | dist/pc/game.mjs | 2f843841f983ec230ded43e0d02b411219fc19c8 | https://shuttle-legends-play.onrender.com/pc/ |
| PROD-MOBILE (Main Mobile) | main | 5.1.3 | dist/game.mjs | 2f843841f983ec230ded43e0d02b411219fc19c8 | https://shuttle-legends-play.onrender.com/mobile/ |
| STG-PC (Staging PC) | develop | 4.11.4 | dist/game.mjs | b5d35d5bf0ca3bbf84983903d97d48cd97fd7769 | https://badminton-game-k17c.onrender.com/ |
| STG-MOBILE (Staging Mobile) | feature/mobile | 5.1.3 | dist/game.mjs | 64ea37da6b159f13a9eb50010dee8fea34b7c5cb | https://badminton-game-mobile-staging.onrender.com/ |

Hai bản Main cùng branch/service/SHA nhưng entry và override khác nhau; PC override game.mjs và arena3d.mjs, các module khác dùng chung dist. Root Production tự detect; dùng route tường minh để QA. Hai Staging là service riêng. SHA trên là HEAD đã kiểm tra, không mặc định đồng nghĩa bản runtime live. Không bump nhãn game vì chỉ đồng bộ docs.

**Quy định bắt buộc:** mỗi task và report ghi TARGET (một hoặc nhiều ID trong bốn target), branch + SHA, source/route, quyền, impacted/unaffected/N/A, QA từng target. Nếu người dùng không rõ target, hỏi Product Owner trước khi sửa code hoặc deploy. Không tự mở rộng qua target khác. Mọi thay đổi shared module hoặc main cần đánh giá ảnh hưởng cả Main PC và Main Mobile; deploy main là deploy chung, không được gọi là deploy riêng PC/Mobile. Production cần approval đúng candidate và scope, không tự merge Staging sang main. Chỉ PM cập nhật master state và phối hợp Agent 05. Nhánh `docs/ai-framework-v3` dùng cho hồ sơ Markdown chung, không phải nhánh game, không gắn Render; không merge vào nhánh game chỉ vì đồng bộ tài liệu.

[Audit mapping](../reports/GITHUB-AUDIT-20261222/02_UPDATE_LOGIC.md)

> Phần lịch sử dưới đây được giữ để đối chiếu; quy định và mapping mới nhất ở trên có ưu tiên.


## AV-DIVE · 21/12/2026 — Cập nhật theo V3

Nguồn: [PC Staging `f694167`](https://github.com/shintuken/Badminton_game/blob/f694167254690dbf826916d3123c4b4a48750e38/HOTFIX-AUDIO-VIEWPORT-CHANGELOG.md) · [Mobile Staging `15f4c33`](https://github.com/shintuken/Badminton_game/blob/15f4c3347ae006c3b1c70a4831d291cf4849c501/HOTFIX-AUDIO-VIEWPORT-CHANGELOG.md) · [Agent 01](../reports/V3-DRY/01_FIX_BUG.md) · [Agent 02](../reports/V3-DRY/02_UPDATE_LOGIC.md) · [Agent 03](../reports/V3-DRY/03_UPDATE_VISUAL.md) · [Agent 04](../reports/V3-DRY/04_UPDATE_SOUND.md) · [Agent 05](../reports/V3-DRY/05_DOCUMENTATION.md). SHA theo xác minh PM ở lượt triển khai trước; lượt V3-DRY không truy vấn lại GitHub/Render hoặc test thiết bị.

### Bắt đầu phiên mới

1. Đọc [AGENTS.md](../AGENTS.md), [quy trình V3](../AGENT_PROTOCOL.md), [PROJECT_STATE](../PROJECT_STATE.md), [backlog](../management/MASTER_BACKLOG.md), [lock](../management/AGENT_LOCK.md) và report gần nhất. Không dùng hồi ức chat làm nguồn thay thế Markdown.
2. PM khởi chạy đúng agent bằng khả năng thật của runtime; mỗi agent ACK, trao đổi contract, test và ghi report riêng. Nếu công cụ không hỗ trợ subagent hay không có nơi lưu chung, báo SYNC_PENDING/BLOCKED và chuyển hồ sơ riêng; không giả định ChatGPT/Codex/Antigravity tự giao tiếp hay cùng bộ nhớ.
3. Lượt V3-DRY là thực thi thật các phiên con 01–05, **chỉ đọc/audit/retest local** và ghi Markdown quản trị. Các report độc lập: [Agent 01](../reports/V3-DRY/01_FIX_BUG.md) · [Agent 02](../reports/V3-DRY/02_UPDATE_LOGIC.md) · [Agent 03](../reports/V3-DRY/03_UPDATE_VISUAL.md) · [Agent 04](../reports/V3-DRY/04_UPDATE_SOUND.md) · [Agent 05](../reports/V3-DRY/05_DOCUMENTATION.md). Kết quả 164/164 ca hotfix chuẩn local/mock, thêm 10/10 mock renderGuest; thiết bị thật NOT RUN.
4. Last known SHA đã deploy ở lượt trước: PC `f694167254690dbf826916d3123c4b4a48750e38` https://badminton-game-k17c.onrender.com/; Mobile `15f4c3347ae006c3b1c70a4831d291cf4849c501` https://badminton-game-mobile-staging.onrender.com/; Production giữ `2f843841f983ec230ded43e0d02b411219fc19c8` https://shuttle-legends-play.onrender.com/. Chưa recheck live lượt này. Không thay quyền hoặc mở khóa repo chỉ dựa trên snapshot.
5. Tiếp theo: review QA trên iPhone/Edge và Online host/guest cùng version, ghi báo cáo thật theo [QA_CHECKLIST](../docs/QA_CHECKLIST.md). Loading model, animation, VFX tách task, chưa sửa. Không tự rollback J hoặc mở lại gộp URL vì những vấn đề quyết định lịch sử. Production cần Product Owner duyệt đúng SHA sau nghiệm thu.

Lời nhắc dành cho AI mới: “Đọc AGENTS.md và AGENT_PROTOCOL.md trong bộ SL_V3. Xác minh role, task, phiên/runtime, quyền và baseline. Chỉ làm phạm vi được cấp; trao đổi trực tiếp với Agent liên quan, ghi Sync Report riêng, gửi Agent05 và PM. Nếu thiếu nguồn hoặc quyền, báo Blocked. Không tự push, merge hay deploy Production.”

---

## Lịch sử V2 — DOC-001 / LOG review

Các mục sau giữ nguyên kết quả audit baseline cũ; nếu khác phần AV-DIVE phía trên, dùng đúng SHA khi đối chiếu, không coi lịch sử là mô tả bản Staging mới.

Giải nén nguyên thư mục vào nơi công cụ được đọc. Nếu đã có AGENTS.md khác, giữ riêng thư mục V2 và chỉ rõ đường dẫn. Với ChatGPT, Codex, Antigravity hoặc công cụ khác, dùng lời nhắc sau khi cấp quyền đọc.

> Đọc AGENTS.md trong bộ SL_V2. Nhận vai trò 05 Documentation. Chỉ thực hiện Sync Report ở chế độ đọc. Tóm tắt trạng thái, quyết định đang hoãn, dữ liệu chưa xác minh và bước tiếp theo. Không sửa file, truy cập repo hoặc deploy.

Khi khởi tạo, đối chiếu trạng thái mới nhất ở PROJECT_STATE.md và MASTER_BACKLOG.md. Lock UNINITIALIZED, URL hợp nhất đang hoãn, SHA đang deploy chưa xác minh. Không dùng trạng thái của bản khởi tạo cũ để kết luận hàng đợi hiện tại. Nếu công cụ không đọc được file, cung cấp nội dung file cần thiết và đánh dấu bản sao chỉ đọc. Không giả định bản ZIP tự đồng bộ.

## Điểm dừng

Đã soạn khung V2 từ V1 và lịch sử dự án. Đã kiểm tra develop ở DOC-001. PM tiếp nhận phản hồi sau lượt đọc thử.

## Mẫu cho lần sau

Ghi thời gian, tác giả, task, phiên, SHA gốc và ứng viên, thay đổi chưa commit, test đã chạy, tài liệu liên quan, quyền còn hiệu lực, việc cần tránh và bước tiếp theo. Dẫn tới nguồn theo đường dẫn tương đối. Xóa thông tin xác thực khỏi log trước khi chia sẻ.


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

## Điểm tiếp nhận mới nhất · PM-001

Đọc [báo cáo PM](../reports/AGENT_00_REPORT.md), [Logic](../reports/AGENT_02_REPORT.md) và [Documentation](../reports/AGENT_05_REPORT.md). Bài test thực hiện các vai trò trong một phiên, chưa kiểm thử nền tảng bên ngoài. LOG-001/002 và PM-001 chờ review. Bước tiếp theo: trình Product Owner chốt cơ chế J và phương án parity; chỉ mở task triển khai khi được phép. Giữ lock UNINITIALIZED. Mọi T-* trong thư mục fixture là dữ liệu giả.
