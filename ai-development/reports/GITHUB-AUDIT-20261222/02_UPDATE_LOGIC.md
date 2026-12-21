# Agent 02 — Update Logic · Audit 4 đích phiên bản GitHub (read-only)

**Thời điểm:** 21/12/2026 theo ngữ cảnh dự án. **Repo:** `shintuken/Badminton_game`. Đọc connector GitHub trực tiếp các HEAD, sau đó fetch từng file theo SHA đã xác nhận. Không thay đổi file/branch, không commit, không deploy Render.

## Mapping phiên bản

| Đích | Nhánh GitHub / SHA HEAD | Entry HTML / game source | Nhãn phiên bản trong entry | Blob SHA của game.mjs |
|---|---|---|---|---|
| PC Staging | `develop` / `f694167254690dbf826916d3123c4b4a48750e38` | `dist/index.html` / `dist/game.mjs` | 4.11.4 | `9050cadbd9e0b47544424ea969d692e9dd225437` |
| Mobile Staging | `feature/mobile` / `15f4c3347ae006c3b1c70a4831d291cf4849c501` | `dist/index.html` / `dist/game.mjs` | 5.1.3 | `bb5def851543832a30a1bd09512db20199e80368` |
| PC Production | `main` / `2f843841f983ec230ded43e0d02b411219fc19c8` | `dist/pc/index.html` / `dist/pc/game.mjs` | 4.11.4 | `51220d7fd558815104c0c3cfcc391860b6677724` |
| Mobile Production | `main` / `2f843841f983ec230ded43e0d02b411219fc19c8` | `dist/index.html` / `dist/game.mjs` | 5.1.3 | `17aff64e49d792d4f260c604e352efba3ecab99d` |

- `package.json` của develop là 4.11.4, feature/mobile và main là 5.1.3. Không dùng duy nhất package version ở main để gọi bản PC Product là 5.1.3; PC HTML có `data-game="./game.mjs?v=4.11.4"`, mobile HTML có `v=5.1.3`. Hotfix không bump các version nhãn này; phải ghi kèm SHA để nhận diện.
- Hai HEAD staging đang ở commit "Staging hotfix: single-source BGM, audio settings, stable viewport and online diving"; HEAD main còn commit "Product: add branded social sharing link preview". Các blob game.mjs staging khớp kiểm thử local trước đây.

## Route Product và Staging

`main/server.mjs` blob `d5214aebbbfe7f859763ddd5da7b9f7f31e9def4`, dòng 22–28, 47–84, 183–185:
- Khi product mode bật (mặc định `process.env.SHUTTLE_RELEASE!=='staging'`), một origin và một WebSocket room service cho cả PC/Mobile.
- `/pc/` phục vụ `dist/pc/index.html`, base href `/pc/`; `/pc/game.mjs` và `/pc/arena3d.mjs` whitelist override tại `dist/pc/`. Các module/tài nguyên khác phục vụ chung từ `dist/`.
- `/mobile/` phục vụ `dist/index.html` và `/mobile/game.mjs` -> `dist/game.mjs`.
- Root `/` tự chọn từ sec-ch-ua-mobile/User-Agent, `?mobile=1/0` override nếu không có route rõ ràng; iPad kiểu Macintosh có redirect JS dựa vào maxTouchPoints. Explicit `/pc/` hoặc `/mobile/` ưu tiên hơn query. Product hide GD Hub/bot tuning, chặn lab/review route; không suy diễn source Staging giống Product.
- Hai nhánh Staging dùng cùng blob server `cc40384a11d3013c65bd7681e811f1dc5b498740`, dòng 7, 22–45: root serve `dist/index.html`, URL module tương ứng trong dist. Không có routing Product ở server staging. Không ghép hai service Staging thành một phòng Online tương thích chưa kiểm thử.
- URL từng đích đã biết trong dự án: PC Staging `https://badminton-game-k17c.onrender.com/`; Mobile Staging `https://badminton-game-mobile-staging.onrender.com/`; PC Product `https://shuttle-legends-play.onrender.com/pc/`; Mobile Product `https://shuttle-legends-play.onrender.com/mobile/`. Agent này xác minh source routing, không kiểm tra live URL/Render deploy lại; PM cần đối chiếu service branch/commit/status và runtime trước tuyên bố bản đang live.

## Governance branch

Search branches không lọc, tiếp tục cursor tới hết: 6 nhánh: `backup/v4.7-before-physics`, `backup/v4.8-before-arcade-rollback`, `develop`, `feature/mobile`, `feature/mobile-hud-prototype-v507`, `main`. Search docs/agent/governance đều không có kết quả. **Chưa có nhánh governance/docs độc lập.** Thử đọc `AGENTS.md`, `docs/AGENTS.md`, `management/MASTER_BACKLOG.md` tại cả 3 HEAD đều không trả file. Chưa kiểm kê mọi thư mục/tên tài liệu khác nên không kết luận toàn repo không có Markdown governance khác.

## Bàn giao PM / Documentation

Dùng branch + immutable SHA + route/source path + game blob/version nhãn làm khóa mapping bốn đích. Không ghi nhãn "4 branch" vì 2 Production dùng chung main. Nếu yêu cầu tách docs governance khỏi game để không tự deploy, cần nhánh mới riêng được PM/Product Owner duyệt; không đưa doc-only thay đổi vào main/develop/feature/mobile nếu chưa xác minh cấu hình auto deploy. Phê duyệt Production riêng, không tự merge. **Read-only PASS** mapping cấu trúc source; runtime Live/QA NOT RUN trong nhiệm vụ này.
