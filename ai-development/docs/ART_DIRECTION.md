# Định hướng mỹ thuật

## AV-DIVE · 21/12/2026 — Cập nhật theo V3

Nguồn: [PC Staging `f694167`](https://github.com/shintuken/Badminton_game/blob/f694167254690dbf826916d3123c4b4a48750e38/HOTFIX-AUDIO-VIEWPORT-CHANGELOG.md) · [Mobile Staging `15f4c33`](https://github.com/shintuken/Badminton_game/blob/15f4c3347ae006c3b1c70a4831d291cf4849c501/HOTFIX-AUDIO-VIEWPORT-CHANGELOG.md) · [Agent 03](../reports/V3-DRY/03_UPDATE_VISUAL.md). SHA theo xác minh PM ở lượt triển khai trước; lượt V3-DRY không truy vấn lại GitHub/Render hoặc test thiết bị.

Không thay định hướng, model, rig, splash art hoặc asset VFX trong AV-DIVE. Loading model và nâng cấp animation/VFX vẫn là task riêng; [Animation/VFX](ANIMATION_VFX.md) ghi nhận hiện trạng và rủi ro. Không re-audit toàn bộ asset tại hai candidate mới; bảng V2 dưới đây là lịch sử baseline. Test asset binary/model/device thật NOT RUN.

---

## Lịch sử V2 — DOC-001 / LOG review

Các mục sau giữ nguyên kết quả audit baseline cũ; nếu khác phần AV-DIVE phía trên, dùng đúng SHA khi đối chiếu, không coi lịch sử là mô tả bản Staging mới.

**DOC-001 · Agent 05 · 21/12/2026**  
[develop · c0bc370b47](https://github.com/shintuken/Badminton_game/tree/c0bc370b477e16810579e2792357382e8ff83c80/) · Đọc mã tĩnh. Chưa chạy game hoặc kiểm thử thiết bị.

Định hướng đã duyệt là Chibi 3D Fantasy. Mỗi nhân vật cần đọc được qua màu, dáng và vợt ở kích thước thi đấu. Các giá trị dưới đây lấy từ khai báo model và màu tướng, chưa kiểm tra hình render.

| Tướng | Tệp trong dist/models | Chiều cao thiết lập | Màu chính |
|---|---|---:|---|
| Lyra | lyra.glb | 1,66 | #74D9FF |
| Kael | kael.glb | 1,68 | #FF7844 |
| Zephyr | zephyr.glb | 1,68 | #66FFD8 |
| Titan | titan.glb | 1,76 | #FFC36B |
| Volt | volt.glb?v=rig2 | 1,68 | #C49BFF |

Lyra khai báo reverseGrip. Khi review, chụp cận tay cầm tại tư thế nghỉ và tiếp xúc cầu. Titan có chiều cao thiết lập cao nhất trong các dòng trên. Các giá trị là đơn vị của trình nạp model.

GLB dùng rig và clip đồng hành. Khi rig cơ bản hiện, game gọi drawBasic. Cần kiểm tra riêng model trong chọn tướng và trong trận, tránh kết luận asset tải thành công chỉ từ màn preview. Đường dẫn trong code chưa chứng minh từng file nhị phân tồn tại hoặc có đủ quyền phân phối.

## Đối chiếu tại commit

[dist/engine.mjs · L19-25](https://github.com/shintuken/Badminton_game/blob/c0bc370b477e16810579e2792357382e8ff83c80/dist/engine.mjs#L19-L25) · [dist/game.mjs · L136-146](https://github.com/shintuken/Badminton_game/blob/c0bc370b477e16810579e2792357382e8ff83c80/dist/game.mjs#L136-L146) · [dist/game.mjs · L874](https://github.com/shintuken/Badminton_game/blob/c0bc370b477e16810579e2792357382e8ff83c80/dist/game.mjs#L874) · [dist/game.mjs · L999](https://github.com/shintuken/Badminton_game/blob/c0bc370b477e16810579e2792357382e8ff83c80/dist/game.mjs#L999) · [dist/glb.mjs](https://github.com/shintuken/Badminton_game/blob/c0bc370b477e16810579e2792357382e8ff83c80/dist/glb.mjs)

## Kiểm tra tiếp theo

So hình chọn tướng với nhân vật trên sân ở cùng góc nhìn. Xem [bộ ca kiểm thử](QA_CHECKLIST.md) và [sai lệch](../handoff/KNOWN_ISSUES.md).
