# Triển khai

## Bốn target bắt buộc — xác minh GitHub và cấu hình service 22/12/2026 (GMT+7)
| Target | Nhánh | Version nhãn | Source game | SHA HEAD | URL |
|---|---|---|---|---|---|
| PROD-PC (Main PC) | main | 4.11.4 | dist/pc/game.mjs | 2f843841f983ec230ded43e0d02b411219fc19c8 | https://shuttle-legends-play.onrender.com/pc/ |
| PROD-MOBILE (Main Mobile) | main | 5.1.3 | dist/game.mjs | 2f843841f983ec230ded43e0d02b411219fc19c8 | https://shuttle-legends-play.onrender.com/mobile/ |
| STG-PC (Staging PC) | develop | 4.11.4 | dist/game.mjs | f694167254690dbf826916d3123c4b4a48750e38 | https://badminton-game-k17c.onrender.com/ |
| STG-MOBILE (Staging Mobile) | feature/mobile | 5.1.3 | dist/game.mjs | 15f4c3347ae006c3b1c70a4831d291cf4849c501 | https://badminton-game-mobile-staging.onrender.com/ |

Hai bản Main cùng branch/service/SHA nhưng entry và override khác nhau; PC override game.mjs và arena3d.mjs, các module khác dùng chung dist. Root Production tự detect; dùng route tường minh để QA. Hai Staging là service riêng. SHA trên là HEAD đã kiểm tra, không mặc định đồng nghĩa bản runtime live. Không bump nhãn game vì chỉ đồng bộ docs.

**Quy định bắt buộc:** mỗi task và report ghi TARGET (một hoặc nhiều ID trong bốn target), branch + SHA, source/route, quyền, impacted/unaffected/N/A, QA từng target. Nếu người dùng không rõ target, hỏi Product Owner trước khi sửa code hoặc deploy. Không tự mở rộng qua target khác. Mọi thay đổi shared module hoặc main cần đánh giá ảnh hưởng cả Main PC và Main Mobile; deploy main là deploy chung, không được gọi là deploy riêng PC/Mobile. Production cần approval đúng candidate và scope, không tự merge Staging sang main. Chỉ PM cập nhật master state và phối hợp Agent 05. Nhánh `docs/ai-framework-v3` dùng cho hồ sơ Markdown chung, không phải nhánh game, không gắn Render; không merge vào nhánh game chỉ vì đồng bộ tài liệu.

[Audit mapping](../reports/GITHUB-AUDIT-20261222/02_UPDATE_LOGIC.md)

> Phần lịch sử dưới đây được giữ để đối chiếu; quy định và mapping mới nhất ở trên có ưu tiên.


## AV-DIVE · 21/12/2026 — Cập nhật theo V3

Nguồn: [PC Staging `f694167`](https://github.com/shintuken/Badminton_game/blob/f694167254690dbf826916d3123c4b4a48750e38/HOTFIX-AUDIO-VIEWPORT-CHANGELOG.md) · [Mobile Staging `15f4c33`](https://github.com/shintuken/Badminton_game/blob/15f4c3347ae006c3b1c70a4831d291cf4849c501/HOTFIX-AUDIO-VIEWPORT-CHANGELOG.md) · [Agent 05](../reports/V3-DRY/05_DOCUMENTATION.md). SHA theo xác minh PM ở lượt triển khai trước; lượt V3-DRY không truy vấn lại GitHub/Render hoặc test thiết bị.

Thông tin được PM xác minh ở lượt deploy AV-DIVE trước; **không xác minh lại live trong lượt V3-DRY**. Đọc [PROJECT_STATE](../PROJECT_STATE.md) và [RELEASE_LOG](../management/RELEASE_LOG.md) trước khi sử dụng, đối chiếu Render/GitHub mới nếu cần thao tác.

| Service | Nhánh | SHA đã live / giữ nguyên | Deploy ID | URL |
|---|---|---|---|---|
| PC Staging `[ID nội bộ]` | develop | `f694167254690dbf826916d3123c4b4a48750e38` | `[ID nội bộ]` | https://badminton-game-k17c.onrender.com/ |
| Mobile Staging `[ID nội bộ]` | feature/mobile | `15f4c3347ae006c3b1c70a4831d291cf4849c501` | `[ID nội bộ]` | https://badminton-game-mobile-staging.onrender.com/ |
| Production `[ID nội bộ]` | main | `2f843841f983ec230ded43e0d02b411219fc19c8` (giữ nguyên) | `[ID nội bộ]` | https://shuttle-legends-play.onrender.com/ |

Lượt trước quan sát hai dịch vụ Staging chưa tự khởi động deploy sau push, lịch sử dùng API nên PM trigger đúng hai service; không đổi config hoặc tạo service mới. Render đều báo live đúng commit, home HTTP thành công, module hotfix khớp byte bản kiểm thử. Không coi đó là smoke test game Online hoặc QA trên thiết bị thật. Production không bị update ref/deploy.

Chờ Product Owner kiểm tra thiết bị thật trước khi yêu cầu Production. Nếu QA fail, báo PM, xác minh baseline/head và đề xuất revert atomically trên Staging, không force-push, không sửa main. Baseline trước AV-DIVE: develop `c0bc370b477e16810579e2792357382e8ff83c80`, feature/mobile `8b644b231bedad7c5f34b15c5f78fbc6e571457a`. Revert/deploy rollback cần quyền riêng và xác minh các thay đổi sau đó.

---

## Lịch sử V2 — DOC-001 / LOG review

Các mục sau giữ nguyên kết quả audit baseline cũ; nếu khác phần AV-DIVE phía trên, dùng đúng SHA khi đối chiếu, không coi lịch sử là mô tả bản Staging mới.

**DOC-001 · Agent 05 · 21/12/2026**  
[develop · c0bc370b47](https://github.com/shintuken/Badminton_game/tree/c0bc370b477e16810579e2792357382e8ff83c80/) · Đọc mã tĩnh. Chưa chạy game hoặc kiểm thử thiết bị.

## Cấu hình khai báo trên develop

| Trường | render.yaml | Hướng dẫn Render trong repo |
|---|---|---|
| Tên dịch vụ | shuttle-legends | Badminton_game |
| Nhánh Staging | develop | develop |
| Build | Chuỗi rỗng | node --check server.mjs |
| Start | node server.mjs | node server.mjs |
| Auto Deploy | Chưa thấy khai báo trong YAML | Ghi On Commit |

YAML khai báo runtime Node, gói free, health check / và NODE_ENV=production. Giá trị biến môi trường này không xác nhận đây là dịch vụ Production. URL Staging theo tài liệu là https://badminton-game-k17c.onrender.com. Chưa truy cập Render hoặc kiểm tra bản chạy.

## Kiểm soát trước khi phát hành

PM cần đối chiếu đúng ID dịch vụ, repo, nhánh, build, start, health check và sự kiện deploy thực tế. Ghi SHA đang chạy và bản ổn định có thể phục hồi. Khi tên dịch vụ chưa khớp, chưa thể kết luận YAML điều khiển dịch vụ mà hướng dẫn mô tả.

Sau khi được phép triển khai, đối chiếu SHA, thử tải trang, kết nối phòng và chơi một pha cầu. Nếu lỗi, ghi log, xác định bản ổn định và thực hiện phương án rollback đã duyệt. Production cần Product Owner duyệt đúng ứng viên. Không có thao tác deploy trong DOC-001.

## Đối chiếu tại commit

[render.yaml](https://github.com/shintuken/Badminton_game/blob/c0bc370b477e16810579e2792357382e8ff83c80/render.yaml) · [docs/RENDER-DEPLOY.md](https://github.com/shintuken/Badminton_game/blob/c0bc370b477e16810579e2792357382e8ff83c80/docs/RENDER-DEPLOY.md) · [server.mjs · L290](https://github.com/shintuken/Badminton_game/blob/c0bc370b477e16810579e2792357382e8ff83c80/server.mjs#L290) · [package.json](https://github.com/shintuken/Badminton_game/blob/c0bc370b477e16810579e2792357382e8ff83c80/package.json)

## Kiểm tra tiếp theo

So SHA đã duyệt với bản chạy và kết quả smoke test. Chỉ kiểm tra trong phạm vi được phép. Xem [bộ ca kiểm thử](QA_CHECKLIST.md) và [sai lệch](../handoff/KNOWN_ISSUES.md).
