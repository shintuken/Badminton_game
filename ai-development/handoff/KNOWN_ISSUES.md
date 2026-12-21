# Báo cáo đối chiếu

## AV-DIVE · 21/12/2026 — Cập nhật theo V3

Nguồn: [PC Staging `f694167`](https://github.com/shintuken/Badminton_game/blob/f694167254690dbf826916d3123c4b4a48750e38/HOTFIX-AUDIO-VIEWPORT-CHANGELOG.md) · [Mobile Staging `15f4c33`](https://github.com/shintuken/Badminton_game/blob/15f4c3347ae006c3b1c70a4831d291cf4849c501/HOTFIX-AUDIO-VIEWPORT-CHANGELOG.md) · [Agent 01](../reports/V3-DRY/01_FIX_BUG.md) · [Agent 02](../reports/V3-DRY/02_UPDATE_LOGIC.md) · [Agent 03](../reports/V3-DRY/03_UPDATE_VISUAL.md) · [Agent 04](../reports/V3-DRY/04_UPDATE_SOUND.md) · [Agent 05](../reports/V3-DRY/05_DOCUMENTATION.md). SHA theo xác minh PM ở lượt triển khai trước; lượt V3-DRY không truy vấn lại GitHub/Render hoặc test thiết bị.

| Hạng mục | Trạng thái theo SHA AV-DIVE | Bằng chứng và bước sau |
|---|---|---|
| SND-001/002 BGM overlap/mute/volume | Đã có patch live Staging theo lượt trước; Staging QA | 72/72 audio mock + 32/32 settings/layout; iPhone/Edge thật và OGG decode NOT RUN. Chưa có fallback codec hoặc khóa xuyên hai browser foreground. Check label musicStarted không đồng nghĩa playback. |
| BUG-001 intro viewport jitter | Đã có patch live Staging theo lượt trước; Staging QA | Fade-only, giữ viewport meta, canvas resize ổn định theo mock. Root cause thực/hiệu quả Safari/Edge chưa xác minh; lấy trace nếu còn giật. |
| LOG-001/002 Diving/charge Online | Đã có patch live Staging theo lượt trước; Staging QA | 60/60 rescue +10/10 renderGuest local/mock. Cùng lớp RescueMatch, không đồng nghĩa parity mạng hoặc tùy chỉnh GD/charge. WebSocket 2 người/RTT/reconnect/pose thật NOT RUN. D02 lịch sử vẫn cần quyết định riêng. |
| Loading model | OPEN, chưa sửa | Initial loader chưa await GLB. Warm chạy sau sl-initial-ready; loadingScreen gom pending nhưng không chờ Promise. Tách task ready/fallback, thử mạng chậm/lỗi; không gộp vào AV-DIVE. |
| Animation/VFX | OPEN, chưa nâng cấp | Dive có 5 hướng và groundDive phụ thuộc GLB; lunge chưa dedicated clip. Cần brief và test pose/contact/asset, không tự đổi hitbox/recovery hoặc gameplay. |
| Nhãn README/phím và YAML | Lịch sử DOC-001, chưa re-audit mới | Xem baseline bên dưới; không khẳng định hiện còn lệch nếu chưa đọc HEAD mới. |
| Gộp URL PC/Mobile | Quyết định D03 lịch sử | Không tự mở task hoặc thay route; PM đọc quyết định mới nhất. |

Production giữ nguyên; QA thiết bị thực còn NOT RUN. Checkpoint/rollback và blocker thuộc PM; xem [Release log](../management/RELEASE_LOG.md) và [QA](../docs/QA_CHECKLIST.md). Không coi ticket bug “đã khỏi” khi mới PASS mock.

---

## Lịch sử V2 — DOC-001 / LOG review

Các mục sau giữ nguyên kết quả audit baseline cũ; nếu khác phần AV-DIVE phía trên, dùng đúng SHA khi đối chiếu, không coi lịch sử là mô tả bản Staging mới.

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

### Danh mục nguồn đã đọc

- [README.md](https://github.com/shintuken/Badminton_game/blob/c0bc370b477e16810579e2792357382e8ff83c80/README.md)
- [package.json](https://github.com/shintuken/Badminton_game/blob/c0bc370b477e16810579e2792357382e8ff83c80/package.json)
- [render.yaml](https://github.com/shintuken/Badminton_game/blob/c0bc370b477e16810579e2792357382e8ff83c80/render.yaml)
- [server.mjs](https://github.com/shintuken/Badminton_game/blob/c0bc370b477e16810579e2792357382e8ff83c80/server.mjs)
- [docs/RENDER-DEPLOY.md](https://github.com/shintuken/Badminton_game/blob/c0bc370b477e16810579e2792357382e8ff83c80/docs/RENDER-DEPLOY.md)
- [dist/game.mjs](https://github.com/shintuken/Badminton_game/blob/c0bc370b477e16810579e2792357382e8ff83c80/dist/game.mjs)
- [dist/gd-config.mjs](https://github.com/shintuken/Badminton_game/blob/c0bc370b477e16810579e2792357382e8ff83c80/dist/gd-config.mjs)
- [dist/skill-balance.mjs](https://github.com/shintuken/Badminton_game/blob/c0bc370b477e16810579e2792357382e8ff83c80/dist/skill-balance.mjs)
- [dist/engine.mjs](https://github.com/shintuken/Badminton_game/blob/c0bc370b477e16810579e2792357382e8ff83c80/dist/engine.mjs)
- [dist/tutorial.mjs](https://github.com/shintuken/Badminton_game/blob/c0bc370b477e16810579e2792357382e8ff83c80/dist/tutorial.mjs)
- [dist/resource-loading.mjs](https://github.com/shintuken/Badminton_game/blob/c0bc370b477e16810579e2792357382e8ff83c80/dist/resource-loading.mjs)
- [dist/initial-loading.mjs](https://github.com/shintuken/Badminton_game/blob/c0bc370b477e16810579e2792357382e8ff83c80/dist/initial-loading.mjs)
- [dist/charge-feel.mjs](https://github.com/shintuken/Badminton_game/blob/c0bc370b477e16810579e2792357382e8ff83c80/dist/charge-feel.mjs)
- [dist/charge-config.mjs](https://github.com/shintuken/Badminton_game/blob/c0bc370b477e16810579e2792357382e8ff83c80/dist/charge-config.mjs)
- [dist/sfx.mjs](https://github.com/shintuken/Badminton_game/blob/c0bc370b477e16810579e2792357382e8ff83c80/dist/sfx.mjs)
- [dist/sfx-sheet.mjs](https://github.com/shintuken/Badminton_game/blob/c0bc370b477e16810579e2792357382e8ff83c80/dist/sfx-sheet.mjs)
- [dist/voice.mjs](https://github.com/shintuken/Badminton_game/blob/c0bc370b477e16810579e2792357382e8ff83c80/dist/voice.mjs)
- [dist/voice-sheet.mjs](https://github.com/shintuken/Badminton_game/blob/c0bc370b477e16810579e2792357382e8ff83c80/dist/voice-sheet.mjs)
- [dist/flow.mjs](https://github.com/shintuken/Badminton_game/blob/c0bc370b477e16810579e2792357382e8ff83c80/dist/flow.mjs)
- [dist/net.mjs](https://github.com/shintuken/Badminton_game/blob/c0bc370b477e16810579e2792357382e8ff83c80/dist/net.mjs)
- [dist/scoreboard.mjs](https://github.com/shintuken/Badminton_game/blob/c0bc370b477e16810579e2792357382e8ff83c80/dist/scoreboard.mjs)
- [dist/glb.mjs](https://github.com/shintuken/Badminton_game/blob/c0bc370b477e16810579e2792357382e8ff83c80/dist/glb.mjs)
- [dist/shot-feel.mjs](https://github.com/shintuken/Badminton_game/blob/c0bc370b477e16810579e2792357382e8ff83c80/dist/shot-feel.mjs)
- [dist/stands.mjs](https://github.com/shintuken/Badminton_game/blob/c0bc370b477e16810579e2792357382e8ff83c80/dist/stands.mjs)
- [dist/charge-sheet.mjs](https://github.com/shintuken/Badminton_game/blob/c0bc370b477e16810579e2792357382e8ff83c80/dist/charge-sheet.mjs)
- [dist/rescue-engine.mjs](https://github.com/shintuken/Badminton_game/blob/c0bc370b477e16810579e2792357382e8ff83c80/dist/rescue-engine.mjs)
- [dist/gd-hub.mjs](https://github.com/shintuken/Badminton_game/blob/c0bc370b477e16810579e2792357382e8ff83c80/dist/gd-hub.mjs)
- [dist/index.html](https://github.com/shintuken/Badminton_game/blob/c0bc370b477e16810579e2792357382e8ff83c80/dist/index.html)

## Kết quả bổ sung · LOG-001/002

Xem [Logic](../reports/AGENT_02_REPORT.md) và [PM](../reports/AGENT_00_REPORT.md). DOC-03: changelog sau rollback mô tả J gộp theo lực có chủ đích; chưa xác nhận D02 đã thay thế. DOC-04: Match online thiếu cứu cầu ngoài reach của RescueMatch offline, xác minh qua các lớp engine; chưa thử E2E host/guest. Không có bản sửa. Priority High nếu parity được duyệt.
