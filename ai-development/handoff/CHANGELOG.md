# Lịch sử tài liệu

## LOG-003 — Giao cầu PA1 (22/12/2026)
- Thanh duyệt PA1: người giao đứng yên và ngắm ngang, người nhận tự do di chuyển **trong ô chéo hợp lệ**, mở khóa cả sân ngay khi phát cầu. Chẵn phải, lẻ trái, giữ/thả tích lực 0,8s, tự giới hạn quỹ đạo hợp lệ. Không sửa Main.
- STG-PC `develop` → `1b21cc4e7ce1f1c628b873db5400f7b6534a5674`; STG-MOBILE `feature/mobile` → `4f4dec53399a5f6f748b3d963b2b46cce47baf64`. Render xác minh cả hai deploy đã live đúng SHA; engine.mjs HTTP 200 và blob SHA khớp bản local. Main vẫn `2f843841f983ec230ded43e0d02b411219fc19c8`.
- QA mỗi target: 2160 cú giao, 48 tình huống di chuyển, 48 bot, 8 chuyển điểm/set; PASS tutorial cũ và mới, tốt nghiệp, cú đánh trả; visual mock PASS 24/24. Chưa xác minh gameplay trực tiếp Edge/iPhone hoặc Online hai máy. Task **STAGING QA**, chưa duyệt Production.
- [PM report](../reports/LOG-003/00_PM.md), báo cáo riêng 01/02/03/05 bên cạnh. Agent 04 không cần sửa âm thanh.


## Framework V3.1 | 22/12/2026
- Thêm cấu hình agent xuyên nền tảng, bootstrap, công cụ đồng bộ và kiểm tra Markdown; xem [hướng dẫn](../v31/GUIDE.md) và [báo cáo](../v31/reports/00_PM.md).
- Chỉ thay đổi Framework, không bump game, không deploy, không merge Staging sang Main.
- Git fixture chạy với remote giả lập; không giả kết quả kiểm thử IDE trực tiếp.


## AV-DIVE · 21/12/2026 — Cập nhật theo V3

Nguồn: [PC Staging `f694167`](https://github.com/shintuken/Badminton_game/blob/f694167254690dbf826916d3123c4b4a48750e38/HOTFIX-AUDIO-VIEWPORT-CHANGELOG.md) · [Mobile Staging `15f4c33`](https://github.com/shintuken/Badminton_game/blob/15f4c3347ae006c3b1c70a4831d291cf4849c501/HOTFIX-AUDIO-VIEWPORT-CHANGELOG.md) · [Agent 01](../reports/V3-DRY/01_FIX_BUG.md) · [Agent 02](../reports/V3-DRY/02_UPDATE_LOGIC.md) · [Agent 03](../reports/V3-DRY/03_UPDATE_VISUAL.md) · [Agent 04](../reports/V3-DRY/04_UPDATE_SOUND.md) · [Agent 05](../reports/V3-DRY/05_DOCUMENTATION.md). SHA theo xác minh PM ở lượt triển khai trước; lượt V3-DRY không truy vấn lại GitHub/Render hoặc test thiết bị.

### Hotfix game AV-DIVE — lịch sử triển khai

- Product Owner đã yêu cầu tích hợp Staging; PC `develop` → `f694167254690dbf826916d3123c4b4a48750e38`; Mobile `feature/mobile` → `15f4c3347ae006c3b1c70a4831d291cf4849c501`. Production `main` giữ `2f843841f983ec230ded43e0d02b411219fc19c8`. Hai deploy live, home HTTP và module byte-match do PM xác nhận trong lượt trước; lượt V3-DRY chưa recheck.
- Người chơi dự kiến nhận sửa nhạc chồng/mute/gain, viewport intro và Diving Online. Thay đổi kỹ thuật ở game.mjs/music.mjs/audio-mixer.mjs/sfx.mjs/voice.mjs/stands.mjs/style.css, mobile thêm mobile.css/mobile-controls.mjs; changelog và test đi cùng commit. Không đổi asset, skill/charge balance; loading model/VFX chưa sửa.
- Regression chuẩn 164/164 local/mock. Agent01,02,04 đã chạy lại độc lập và Agent02 thêm 10 ca renderGuest mock; Agent03 audit visual/asset boundaries. Safari/Edge/device/Online thật NOT RUN, chưa Ready for Release.
- Nếu phát sinh regression, PM xác minh tình trạng mới và đề xuất revert trên đúng nhánh staging; không force push, không đổi main. Production cần phê duyệt mới.

### Framework V3 — quy trình và tài liệu, không phải release game

- User yêu cầu Agent độc lập giao tiếp, phân nhiệm và ghi nhớ Markdown sau mỗi task. PM tách V3-DRY thành 5 phiên con thực thi thật, exchange có báo cáo riêng, không làm giả nhiều vai trò.
- Agent05 update delta AV-DIVE cho 12 docs chuyên môn + 3 handoff, giữ nguyên lịch sử V2 theo nhãn. PM sở hữu PROJECT_STATE, management và session log. Chỉ đổi bộ tài liệu quản trị, không sửa source/GitHub/Render trong V3-DRY.

---

## Lịch sử V2 — DOC-001 / LOG review

Các mục sau giữ nguyên kết quả audit baseline cũ; nếu khác phần AV-DIVE phía trên, dùng đúng SHA khi đối chiếu, không coi lịch sử là mô tả bản Staging mới.

## 21/12/2026 · V2

Tách Agent 05, thêm điểm đọc chung, hồ sơ quyết định, tài liệu theo lĩnh vực và mẫu bàn giao. Giữ nguyên V1. Chưa phát hành phiên bản game trong lượt này.

Với mỗi thay đổi game, ghi riêng ngày, phiên bản, task, SHA, thay đổi người chơi thấy, ảnh hưởng kỹ thuật, cách hoàn tác và liên kết tới nhật ký release. Chỉ ghi đã phát hành sau xác minh.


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

## 21/12/2026 — LOG review / PM-001

Bổ sung bằng chứng audit Logic và dry-run 6 vai trò; đính chính thời gian giữ phím và cửa sổ pending trong tài liệu riêng. Không thay đổi game hoặc deploy.
