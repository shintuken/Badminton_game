# Kiến trúc kỹ thuật

## AV-DIVE · 21/12/2026 — Cập nhật theo V3

Nguồn: [PC Staging `f694167`](https://github.com/shintuken/Badminton_game/blob/f694167254690dbf826916d3123c4b4a48750e38/HOTFIX-AUDIO-VIEWPORT-CHANGELOG.md) · [Mobile Staging `15f4c33`](https://github.com/shintuken/Badminton_game/blob/15f4c3347ae006c3b1c70a4831d291cf4849c501/HOTFIX-AUDIO-VIEWPORT-CHANGELOG.md) · [Agent 02](../reports/V3-DRY/02_UPDATE_LOGIC.md) · [Agent 04](../reports/V3-DRY/04_UPDATE_SOUND.md) · [Agent 01](../reports/V3-DRY/01_FIX_BUG.md) · [Agent 03](../reports/V3-DRY/03_UPDATE_VISUAL.md). SHA theo xác minh PM ở lượt triển khai trước; lượt V3-DRY không truy vấn lại GitHub/Render hoặc test thiết bị.

### Online rescue

`game.mjs` chọn RescueMatch cho non-tutorial; host xử lý chính thức, guest nhận event `dive`, `lunge` kèm direction payload và snapshot. `captureState()` giữ player state ngoại trừ `h`/pending, gồm diving, lunging, diveDir, recovery, rescueSlide và stats. Guest sử dụng state host, bỏ local prediction khi diving/lunging; mobile giữ touchAllowed và giới hạn snapshot 0,15 s. Event và state là contract cho animation; không coi pose GLB là hitbox.

Nguồn: [dist/game.mjs · L1368-L1389](https://github.com/shintuken/Badminton_game/blob/f694167254690dbf826916d3123c4b4a48750e38/dist/game.mjs#L1368-L1389) · [dist/game.mjs · L1405-L1426](https://github.com/shintuken/Badminton_game/blob/15f4c3347ae006c3b1c70a4831d291cf4849c501/dist/game.mjs#L1405-L1426) · [dist/game.mjs · L1473](https://github.com/shintuken/Badminton_game/blob/15f4c3347ae006c3b1c70a4831d291cf4849c501/dist/game.mjs#L1473).

### Audio và UI

`music.mjs` dùng WebAudio buffer/source duy nhất mỗi trang, decode bất đồng bộ có chống race; `audio-mixer.mjs` cung cấp gain bus cho effects (master), stands (master × stands × crowd), BGM gain riêng. Source cũ stop trước khi mở mới. Visibility/pagehide dừng nhạc và giảm/dừng âm thanh liên quan, resume cần gesture. Slider update trực tiếp mixer, không đọc lại HTMLAudio.volume. Không bảo đảm khóa nhạc giữa hai cửa sổ foreground.

Viewport meta ổn định; canvas resize theo #world, bỏ resize trùng, force khi đổi quality; mobile pinch guard giới hạn gameplay, không chặn slider modal. ROUND/START dùng fade, không đổi thời gian.

Test engine/mixer/layout mock PASS; browser WebAudio decoder, frame pacing, network hai thiết bị/reconnect và GLB thật NOT RUN. Loading model không nằm trong thay đổi.

---

## Lịch sử V2 — DOC-001 / LOG review

Các mục sau giữ nguyên kết quả audit baseline cũ; nếu khác phần AV-DIVE phía trên, dùng đúng SHA khi đối chiếu, không coi lịch sử là mô tả bản Staging mới.

**DOC-001 · Agent 05 · 21/12/2026**  
[develop · c0bc370b47](https://github.com/shintuken/Badminton_game/tree/c0bc370b477e16810579e2792357382e8ff83c80/) · Đọc mã tĩnh. Chưa chạy game hoặc kiểm thử thiết bị.

## Các lớp và đường đi dữ liệu

1. server.mjs dùng HTTP của Node, phục vụ dist và nhận nâng cấp WebSocket tại /ws. Trình duyệt tải index.html, initial-loading.mjs rồi game.mjs. resource-loading tách việc nạp tài nguyên khỏi trạng thái trận.
2. game.mjs kết nối DOM, thiết lập phím, chọn lớp trận, âm thanh, camera và vòng cập nhật. Khởi tạo Three.js WebGLRenderer trong try và chuyển SoftwareRenderer khi khởi tạo gặp lỗi.
3. engine.mjs giữ Match, điểm, AI, tầm đánh và quỹ đạo. RescueMatch mở rộng offline. TutorialMatch dùng cho hướng dẫn. flow và scoreboard trình bày trạng thái.
4. OnlineClient ở net.mjs giao tiếp phòng. Khi khách dùng dash, client gửi input. Phía chủ áp hành động khách và sử dụng remoteDir cho ô thứ hai. Không giả định server Node chạy toàn bộ vật lý trận.
5. Trường hợp J được nhả đi qua release → tickInput → action → shotType → hit, sau đó launch nếu hợp lệ. Dữ liệu cú đánh đi tới âm thanh và hiệu ứng. point phát sự kiện, cập nhật quyền giao và kiểm tra kết quả.

## Khi truy lỗi

Nếu thao tác sai, kiểm tra bindings, trạng thái giữ và pending trước công thức cú đánh. Nếu chỉ sai ở Online, đối chiếu vai trò host/guest, cấu hình mặc định và lớp Match. Nếu điểm đúng nhưng HUD sai, so dữ liệu scoreboard trước khi sửa engine. Chưa đo độ trễ mạng hay kiểm thử đồng bộ nhiều máy.

## Đối chiếu tại commit

[server.mjs](https://github.com/shintuken/Badminton_game/blob/c0bc370b477e16810579e2792357382e8ff83c80/server.mjs) · [dist/index.html](https://github.com/shintuken/Badminton_game/blob/c0bc370b477e16810579e2792357382e8ff83c80/dist/index.html) · [dist/initial-loading.mjs](https://github.com/shintuken/Badminton_game/blob/c0bc370b477e16810579e2792357382e8ff83c80/dist/initial-loading.mjs) · [dist/resource-loading.mjs](https://github.com/shintuken/Badminton_game/blob/c0bc370b477e16810579e2792357382e8ff83c80/dist/resource-loading.mjs) · [dist/game.mjs · L1-38](https://github.com/shintuken/Badminton_game/blob/c0bc370b477e16810579e2792357382e8ff83c80/dist/game.mjs#L1-L38) · [dist/game.mjs · L1476](https://github.com/shintuken/Badminton_game/blob/c0bc370b477e16810579e2792357382e8ff83c80/dist/game.mjs#L1476) · [dist/game.mjs · L1835-1854](https://github.com/shintuken/Badminton_game/blob/c0bc370b477e16810579e2792357382e8ff83c80/dist/game.mjs#L1835-L1854) · [dist/net.mjs](https://github.com/shintuken/Badminton_game/blob/c0bc370b477e16810579e2792357382e8ff83c80/dist/net.mjs) · [dist/engine.mjs](https://github.com/shintuken/Badminton_game/blob/c0bc370b477e16810579e2792357382e8ff83c80/dist/engine.mjs) · [dist/rescue-engine.mjs](https://github.com/shintuken/Badminton_game/blob/c0bc370b477e16810579e2792357382e8ff83c80/dist/rescue-engine.mjs)

## Kiểm tra tiếp theo

Lần theo một cú đánh từ input đến tính điểm, ghi đường dẫn ở từng bước. Xem [bộ ca kiểm thử](QA_CHECKLIST.md) và [sai lệch](../handoff/KNOWN_ISSUES.md).

## Bổ sung LOG-002

Danh sách event relay đang thiếu dive/lunge. match.lab không nằm trong snapshot; nhiều trường player có thể đi qua spread nếu được tạo. Không coi đổi MatchType đơn lẻ là đủ. Xem [phân tích Logic](../reports/AGENT_02_REPORT.md).
