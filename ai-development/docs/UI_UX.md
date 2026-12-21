# Giao diện

## AV-DIVE · 21/12/2026 — Cập nhật theo V3

Nguồn: [PC Staging `f694167`](https://github.com/shintuken/Badminton_game/blob/f694167254690dbf826916d3123c4b4a48750e38/HOTFIX-AUDIO-VIEWPORT-CHANGELOG.md) · [Mobile Staging `15f4c33`](https://github.com/shintuken/Badminton_game/blob/15f4c3347ae006c3b1c70a4831d291cf4849c501/HOTFIX-AUDIO-VIEWPORT-CHANGELOG.md) · [Agent 01](../reports/V3-DRY/01_FIX_BUG.md) · [Agent 04](../reports/V3-DRY/04_UPDATE_SOUND.md) · [Agent 03](../reports/V3-DRY/03_UPDATE_VISUAL.md). SHA theo xác minh PM ở lượt triển khai trước; lượt V3-DRY không truy vấn lại GitHub/Render hoặc test thiết bị.

- ROUND/START hủy animation cũ và chỉ fade opacity; giữ mốc ROUND 1,5 s/START 0,8 s mặc định, bỏ scale toàn banner. Không đổi nhịp engine/camera đã duyệt.
- Mobile giữ meta viewport ổn định, ngăn pinch/gesture và double-tap trong vùng gameplay thay vì toàn app; modal Settings không bị chặn. Canvas đo theo #world, setSize(w,h,false), bỏ resize trùng và giữ force resize khi đổi quality; CSS canvas 100% và app overflow hidden.
- Toggle BGM/slider dùng handler chung, lưu mức lastMusic dương; gain update ngay, master=0 ngắt voice/crowd/speech, BGM độc lập. UI label musicStarted ghi nhận ý định bật/gesture, không đảm bảo playback.
- Agent01 test 13/13 PC và 19/19 mobile trên handler/DOM/renderer mock; cần Edge/Safari thật để xác nhận root cause intro jitter, native slider, xoay màn hình, thanh URL, touch trong ROUND/START/recovery và mở modal lúc Online.

Nếu vẫn giật, đo frame time p50/p95, visualViewport width/height/offset/scale, #world/canvas bounding rect, số resize mỗi giây và timeline banner; ghi device, browser và SHA. Không coi thay đổi layout là sửa loading 3D (task riêng).

Nguồn: [dist/mobile-controls.mjs](https://github.com/shintuken/Badminton_game/blob/15f4c3347ae006c3b1c70a4831d291cf4849c501/dist/mobile-controls.mjs) · [dist/mobile.css](https://github.com/shintuken/Badminton_game/blob/15f4c3347ae006c3b1c70a4831d291cf4849c501/dist/mobile.css) · [dist/game.mjs · L522-L539](https://github.com/shintuken/Badminton_game/blob/f694167254690dbf826916d3123c4b4a48750e38/dist/game.mjs#L522-L539) · [test-hotfix-settings-layout.mjs](https://github.com/shintuken/Badminton_game/blob/15f4c3347ae006c3b1c70a4831d291cf4849c501/test-hotfix-settings-layout.mjs).

---

## Lịch sử V2 — DOC-001 / LOG review

Các mục sau giữ nguyên kết quả audit baseline cũ; nếu khác phần AV-DIVE phía trên, dùng đúng SHA khi đối chiếu, không coi lịch sử là mô tả bản Staging mới.

**DOC-001 · Agent 05 · 21/12/2026**  
[develop · c0bc370b47](https://github.com/shintuken/Badminton_game/tree/c0bc370b477e16810579e2792357382e8ff83c80/) · Đọc mã tĩnh. Chưa chạy game hoặc kiểm thử thiết bị.

## Hành trình người chơi

Màn tải ban đầu có trạng thái và nút thử lại khi module lỗi. Từ menu, chọn chế độ, tướng, thiết lập phòng hoặc sân rồi vào trận. Luyện tập có lối vào riêng. Trong phòng online, mỗi người chỉ chọn tướng ở ô của mình, nút sẵn sàng cập nhật lobby, nút pause bị vô hiệu trong trận.

| Hành động | P1 mặc định | P2 cùng máy |
|---|---|---|
| Di chuyển | W A S D | Phím mũi tên |
| Bỏ nhỏ / phông | J | 8 hàng số |
| Đập / tạt | K | 9 hàng số |
| Ultimate | L | 0 hàng số |
| Dash | Shift trái | Shift phải |

Trong chế độ khác duo, Shift phải cũng trỏ tới người chơi 0. Online dùng bộ phím P1 cho người tại máy. Cài đặt được lưu và có nhánh chuyển đổi layout cũ, nên cần thử cả hồ sơ sạch lẫn hồ sơ nâng cấp. keyIntro đọc bindings thực tế. README ghi H/J/K đã lệch mặc định.

Scoreboard dùng trạng thái trận. Cung lực 150° chỉ nhận cú 4 và 5 đang giữ trong rally. Khi đầy, hiệu ứng sáng có biên độ nhỏ hơn nếu bật soft flash. Không dùng cung lực để suy ra hồi dash.

**Giới hạn Mobile.** Bản kiểm kê tập trung vào develop. Chưa xác nhận layout cảm ứng, ánh xạ nút hay safe area của nhánh mobile riêng. Không dùng bảng phím làm đặc tả touch.

## Đối chiếu tại commit

[dist/game.mjs · L332-368](https://github.com/shintuken/Badminton_game/blob/c0bc370b477e16810579e2792357382e8ff83c80/dist/game.mjs#L332-L368) · [dist/game.mjs · L1037-1073](https://github.com/shintuken/Badminton_game/blob/c0bc370b477e16810579e2792357382e8ff83c80/dist/game.mjs#L1037-L1073) · [dist/game.mjs · L1611](https://github.com/shintuken/Badminton_game/blob/c0bc370b477e16810579e2792357382e8ff83c80/dist/game.mjs#L1611) · [dist/game.mjs · L1787-1789](https://github.com/shintuken/Badminton_game/blob/c0bc370b477e16810579e2792357382e8ff83c80/dist/game.mjs#L1787-L1789) · [dist/charge-feel.mjs](https://github.com/shintuken/Badminton_game/blob/c0bc370b477e16810579e2792357382e8ff83c80/dist/charge-feel.mjs) · [dist/scoreboard.mjs](https://github.com/shintuken/Badminton_game/blob/c0bc370b477e16810579e2792357382e8ff83c80/dist/scoreboard.mjs) · [dist/index.html](https://github.com/shintuken/Badminton_game/blob/c0bc370b477e16810579e2792357382e8ff83c80/dist/index.html)

## Kiểm tra tiếp theo

Chụp PC và Mobile trong pha cầu sát lưới, kiểm tra chồng lấn. Xem [bộ ca kiểm thử](QA_CHECKLIST.md) và [sai lệch](../handoff/KNOWN_ISSUES.md).
