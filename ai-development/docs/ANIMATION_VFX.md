# Chuyển động và hiệu ứng

## AV-DIVE · 21/12/2026 — Cập nhật theo V3

Nguồn: [PC Staging `f694167`](https://github.com/shintuken/Badminton_game/blob/f694167254690dbf826916d3123c4b4a48750e38/HOTFIX-AUDIO-VIEWPORT-CHANGELOG.md) · [Mobile Staging `15f4c33`](https://github.com/shintuken/Badminton_game/blob/15f4c3347ae006c3b1c70a4831d291cf4849c501/HOTFIX-AUDIO-VIEWPORT-CHANGELOG.md) · [Agent 03](../reports/V3-DRY/03_UPDATE_VISUAL.md) · [Agent 02](../reports/V3-DRY/02_UPDATE_LOGIC.md) · [Agent 01](../reports/V3-DRY/01_FIX_BUG.md). SHA theo xác minh PM ở lượt triển khai trước; lượt V3-DRY không truy vấn lại GitHub/Render hoặc test thiết bị.

Hotfix chỉ thay fade/viewport/resize và logic relay rescue; **không thay GLB/model, các clip animation hoặc VFX**. Mã có directional dive và groundDive, companion 5 hướng; diveClipProgress đọc diving/dash eligibility/input, lunge chưa có nhánh clip riêng, hiện notice/shock/procedural defense pose. Chưa kiểm binary GLB hoặc pose/contact/recovery trên thiết bị.

Contract Agent02↔03: giữ engine hit, recovery/collision; visual dùng state `diving`, `lunging`, `diveDir`, `rescueSlide`, recovery và event direction. Nếu pose urgentSave xuất hiện nhưng không có return/event thật thì không tính dive thành công. Test pose theo hướng, hai bên sân, host/guest, asset fallback và thời điểm trở lại di chuyển; không đổi hitbox/timing chỉ để khớp clip.

Loading model chưa được sửa: prefetch scheduleWarm sau sl-initial-ready; `start()` gom glbReady, nhưng loadingScreen hiện `void Promise.allSettled(pending)` và kết thúc theo timer/skip, không await asset. Có fallback rig, rủi ro người chơi thấy rig thô/model swap trong trận. Task riêng cần acceptance criteria hiển thị model hoặc trạng thái loading rõ, timeout/fallback an toàn, lỗi asset không kẹt vô hạn; không đổi nhịp host/guest khi chưa duyệt.

Nguồn: [dist/game.mjs · L739-L793](https://github.com/shintuken/Badminton_game/blob/15f4c3347ae006c3b1c70a4831d291cf4849c501/dist/game.mjs#L739-L793) · [dist/game.mjs · L1493-L1527](https://github.com/shintuken/Badminton_game/blob/15f4c3347ae006c3b1c70a4831d291cf4849c501/dist/game.mjs#L1493-L1527) · [dist/initial-loading.mjs](https://github.com/shintuken/Badminton_game/blob/15f4c3347ae006c3b1c70a4831d291cf4849c501/dist/initial-loading.mjs).

---

## Lịch sử V2 — DOC-001 / LOG review

Các mục sau giữ nguyên kết quả audit baseline cũ; nếu khác phần AV-DIVE phía trên, dùng đúng SHA khi đối chiếu, không coi lịch sử là mô tả bản Staging mới.

**DOC-001 · Agent 05 · 21/12/2026**  
[develop · c0bc370b47](https://github.com/shintuken/Badminton_game/tree/c0bc370b477e16810579e2792357382e8ff83c80/) · Đọc mã tĩnh. Chưa chạy game hoặc kiểm thử thiết bị.

## Ghép chuyển động

Game nạp shared_anims.glb cho clip chung và dive_save_anims.glb cho hướng cứu cầu có retarget. Các hàm loadGLBClips, attachRacket và retargetDiveClip thuộc glb.mjs. Khi kiểm tra clip mới, so hình ở tư thế chờ, tiếp xúc, kết thúc và trở lại di chuyển. Tách thời điểm render khỏi kết quả va chạm của engine.

| Tình huống | Thông số trình diễn mặc định | Dấu hiệu cần kiểm tra |
|---|---|---|
| Dash | 3 bóng mờ, 0,18 giây, opacity 0,30, vòng sáng 0,24 giây | Bóng bám đúng đường đi, biến mất sau phanh |
| Smash thường / max / Perfect / ultimate | Freeze 40 / 70 / 95 / 110 ms, hạt 4 / 6 / 8 / 14 | So cùng camera, kiểm tra khung tiếp xúc |
| Smash | Ngưỡng trình diễn max 0,95, contactPose 0,57, followPose 0,67 | Không dùng ngưỡng này thay điều kiện crater |
| Dive | Cấu hình animation và recovery cùng 0,74 giây | Không trượt chân, xuyên sàn hoặc còn pose sau reset |
| Thắng / thua | reactionClip ưu tiên nhóm victory, cheer hoặc defeat, cry theo kết quả | Kiểm tra khi thiếu clip và khi bỏ qua ăn mừng |

Mốc ROUND 1,5 giây, START 0,8 giây và ăn mừng 4 giây lấy từ FLOW_BALANCE. Thời gian thực tế còn phụ thuộc thao tác bỏ qua và trạng thái trình diễn.

## Đối chiếu tại commit

[dist/game.mjs · L136-146](https://github.com/shintuken/Badminton_game/blob/c0bc370b477e16810579e2792357382e8ff83c80/dist/game.mjs#L136-L146) · [dist/glb.mjs](https://github.com/shintuken/Badminton_game/blob/c0bc370b477e16810579e2792357382e8ff83c80/dist/glb.mjs) · [dist/flow.mjs](https://github.com/shintuken/Badminton_game/blob/c0bc370b477e16810579e2792357382e8ff83c80/dist/flow.mjs) · [dist/shot-feel.mjs](https://github.com/shintuken/Badminton_game/blob/c0bc370b477e16810579e2792357382e8ff83c80/dist/shot-feel.mjs) · [dist/gd-config.mjs](https://github.com/shintuken/Badminton_game/blob/c0bc370b477e16810579e2792357382e8ff83c80/dist/gd-config.mjs) · [dist/charge-feel.mjs](https://github.com/shintuken/Badminton_game/blob/c0bc370b477e16810579e2792357382e8ff83c80/dist/charge-feel.mjs) · [dist/rescue-engine.mjs](https://github.com/shintuken/Badminton_game/blob/c0bc370b477e16810579e2792357382e8ff83c80/dist/rescue-engine.mjs)

## Kiểm tra tiếp theo

Đối chiếu từng khung trước, trong và sau đập cầu hoặc dash. Xem [bộ ca kiểm thử](QA_CHECKLIST.md) và [sai lệch](../handoff/KNOWN_ISSUES.md).

## Bổ sung LOG-002

GLB dive clip được guard bởi match.lab; pose urgentSave có thể hiện cả khi chưa có cứu cầu thật. Nhận biết bằng event và kết quả return. Xem [Visual](../reports/AGENT_03_REPORT.md).
