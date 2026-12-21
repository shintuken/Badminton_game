# Kỹ năng nhân vật

## AV-DIVE · 21/12/2026 — Cập nhật theo V3

Nguồn: [PC Staging `f694167`](https://github.com/shintuken/Badminton_game/blob/f694167254690dbf826916d3123c4b4a48750e38/HOTFIX-AUDIO-VIEWPORT-CHANGELOG.md) · [Mobile Staging `15f4c33`](https://github.com/shintuken/Badminton_game/blob/15f4c3347ae006c3b1c70a4831d291cf4849c501/HOTFIX-AUDIO-VIEWPORT-CHANGELOG.md) · [Agent 02](../reports/V3-DRY/02_UPDATE_LOGIC.md) · [Agent 03](../reports/V3-DRY/03_UPDATE_VISUAL.md). SHA theo xác minh PM ở lượt triển khai trước; lượt V3-DRY không truy vấn lại GitHub/Render hoặc test thiết bị.

Không sửa skill balance/ultimate hoặc tham số riêng từng tướng trong hotfix. Không có kiểm kê mới toàn bộ asset/tướng tại SHA mới. Giữ tài liệu V2 như lịch sử; đánh giá skill và VFX riêng theo [backlog](../management/MASTER_BACKLOG.md). Runtime skill trên Edge/iPhone thật NOT RUN.

---

## Lịch sử V2 — DOC-001 / LOG review

Các mục sau giữ nguyên kết quả audit baseline cũ; nếu khác phần AV-DIVE phía trên, dùng đúng SHA khi đối chiếu, không coi lịch sử là mô tả bản Staging mới.

**DOC-001 · Agent 05 · 21/12/2026**  
[develop · c0bc370b47](https://github.com/shintuken/Badminton_game/tree/c0bc370b477e16810579e2792357382e8ff83c80/) · Đọc mã tĩnh. Chưa chạy game hoặc kiểm thử thiết bị.

## Hồ sơ mặc định

Chỉ số theo thứ tự tốc độ, lực, chính xác, thủ, nộ. Thời gian tính bằng giây. Cột hồi là trường cooldown trong cấu hình kỹ năng, tách riêng khỏi điều kiện 100 nộ.

| Tướng | Chỉ số | Hồi | Điểm cần đối chiếu |
|---|---|---:|---|
| Lyra | 6/5/9/8/8 | 9 | Bỏ nhỏ làm chậm 1,4 giây, Perfect 2 giây, hệ số 0,72. Ultimate đặt tốc độ còn 75% trong 2,5 giây |
| Kael | 5/10/7/6/8 | 8 | Smash có hệ số thời gian bay 0,88. Perfect thêm 10 nộ. Ultimate có hệ số tốc độ 1,35 |
| Zephyr | 8/5/8/7/6 | 7 | Hệ số vùng Perfect 0,78. Ultimate chuyển hướng 30° tại 55% tiến trình, nhịp sau còn 85% tốc độ |
| Titan | 4/8/7/10/7 | 12 | Đỡ smash thêm 8 nộ. Guard 4 giây, cộng tầm 0,32. Ultimate 6 giây, hệ số tầm 1,35, tốc độ 1,15, phản công 1,25 |
| Volt | 8/6/10/5/7 | 8 | Đổi cú thêm 6 nộ. Độ cong ultimate 1,7. Mồi có opacity 0,18 và kích thước 0,94. Xác suất AI mắc lừa theo cấu hình là 55% / 35% / 18% |

## Ngoại lệ của Kael

Engine từ chối kích hoạt thủ công qua L. Khi launch nhận smash và nộ ≥ 100, cú đánh được đánh dấu kaelUltimate. Nếu đối thủ trả lại cú đó, kiểm tra refunded ngăn hoàn 40 nộ lần hai. Khi ghi điểm bằng cầu có cờ crater, engine kiểm tra tối đa hai hố theo chủ và khoảng cách tối thiểu giữa tâm là 2 × 0,75 + 0,1. Không suy ra mọi smash đều tạo hố.

ULT_BALANCE ánh xạ getter/setter tới trường của từng tướng. Xem [cấu hình gốc](BALANCE_CONFIG.md) để tra các tham số phụ. Các hệ số trong bảng chưa được đo trên bản chạy.

## Đối chiếu tại commit

[dist/engine.mjs · L19-25](https://github.com/shintuken/Badminton_game/blob/c0bc370b477e16810579e2792357382e8ff83c80/dist/engine.mjs#L19-L25) · [dist/engine.mjs · L122-124](https://github.com/shintuken/Badminton_game/blob/c0bc370b477e16810579e2792357382e8ff83c80/dist/engine.mjs#L122-L124) · [dist/engine.mjs · L172](https://github.com/shintuken/Badminton_game/blob/c0bc370b477e16810579e2792357382e8ff83c80/dist/engine.mjs#L172) · [dist/engine.mjs · L187](https://github.com/shintuken/Badminton_game/blob/c0bc370b477e16810579e2792357382e8ff83c80/dist/engine.mjs#L187) · [dist/gd-config.mjs](https://github.com/shintuken/Badminton_game/blob/c0bc370b477e16810579e2792357382e8ff83c80/dist/gd-config.mjs) · [dist/skill-balance.mjs](https://github.com/shintuken/Badminton_game/blob/c0bc370b477e16810579e2792357382e8ff83c80/dist/skill-balance.mjs)

## Kiểm tra tiếp theo

Thử ngưỡng trước và sau khi đầy nộ, kể cả khi kết thúc set. Xem [bộ ca kiểm thử](QA_CHECKLIST.md) và [sai lệch](../handoff/KNOWN_ISSUES.md).
