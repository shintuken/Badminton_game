# Thiết kế trò chơi

## AV-DIVE · 21/12/2026 — Cập nhật theo V3

Nguồn: [PC Staging `f694167`](https://github.com/shintuken/Badminton_game/blob/f694167254690dbf826916d3123c4b4a48750e38/HOTFIX-AUDIO-VIEWPORT-CHANGELOG.md) · [Mobile Staging `15f4c33`](https://github.com/shintuken/Badminton_game/blob/15f4c3347ae006c3b1c70a4831d291cf4849c501/HOTFIX-AUDIO-VIEWPORT-CHANGELOG.md) · [Agent 02](../reports/V3-DRY/02_UPDATE_LOGIC.md) · [Agent 03](../reports/V3-DRY/03_UPDATE_VISUAL.md). SHA theo xác minh PM ở lượt triển khai trước; lượt V3-DRY không truy vấn lại GitHub/Render hoặc test thiết bị.

Thay đổi đã tích hợp ở Staging: Online non-tutorial dùng cùng lớp `RescueMatch` với Offline (trước đây Online dùng `Match`). Vẫn là mô hình host authoritative; tutorial dùng `TutorialMatch` riêng. Online dùng mặc định GD/charge, Offline có thể tùy chỉnh, nên không suy ra mọi tham số giống nhau.

Giữ luật điểm/set, nhịp thi đấu, skill, config cân bằng và thiết kế charge thường. Rescue thành công trả clear phòng thủ chất lượng Good, charge 0. Không tự rollback J theo D02 lịch sử, cần [quyết định PM/Product Owner](../management/DECISION_LOG.md). Đã test local/mock engine trên hai nhánh; trải nghiệm hai thiết bị Online và pose thực NOT RUN. Chi tiết: [gameplay](GAMEPLAY_LOGIC.md), [kiến trúc](TECHNICAL_ARCHITECTURE.md).

---

## Lịch sử V2 — DOC-001 / LOG review

Các mục sau giữ nguyên kết quả audit baseline cũ; nếu khác phần AV-DIVE phía trên, dùng đúng SHA khi đối chiếu, không coi lịch sử là mô tả bản Staging mới.

**DOC-001 · Agent 05 · 21/12/2026**  
[develop · c0bc370b47](https://github.com/shintuken/Badminton_game/tree/c0bc370b477e16810579e2792357382e8ff83c80/) · Đọc mã tĩnh. Chưa chạy game hoặc kiểm thử thiết bị.

Shuttle Legends là game cầu lông đối kháng. Mỗi bên điều khiển một tướng, di chuyển để đón cầu, chọn cú đánh theo vị trí và lực, sau đó dùng nộ để tìm cơ hội kết thúc pha cầu. Năm tướng dùng chung luật ghi điểm.

## Vòng trận

Chọn chế độ → chọn tướng và thiết lập sân → giới thiệu → giao cầu → giằng co → tính điểm → giao lại hoặc kết thúc set. Thắng 2 set thắng trận. Set dừng ngay khi đạt 8, kể cả 8–7. Người ghi điểm nhận quyền giao trong pha tiếp theo. Pha ghi điểm thường đặt thời gian chờ 1,25 giây. Thắng set hoặc trận dùng mốc trình diễn 4 giây.

| Chế độ | Điều cần phân biệt |
|---|---|
| Online | Phòng có chủ và khách. Hai bên xác nhận sẵn sàng. Dùng Match cơ sở |
| Hai người | Chung bàn phím, hai bộ phím riêng |
| Đấu máy | Hồ sơ easy, normal, hard tác động khả năng phản ứng và chọn cú |
| Luyện tập | Nhánh training trong point trả quyền giao cho phía 1 theo chỉ số mảng và bỏ qua tăng điểm set |
| Học cùng Lyra | TutorialMatch xử lý bài học riêng. Tránh dùng kết quả bài học để suy ra luật đấu thường |

Chi tiết về [xử lý cú đánh](GAMEPLAY_LOGIC.md) và [tướng](CHARACTER_SKILLS.md). Số phiên bản package 4.11.4 khác tiêu đề README V4.7.0. Dùng SHA khi bàn giao.

## Đối chiếu tại commit

[README.md](https://github.com/shintuken/Badminton_game/blob/c0bc370b477e16810579e2792357382e8ff83c80/README.md) · [package.json](https://github.com/shintuken/Badminton_game/blob/c0bc370b477e16810579e2792357382e8ff83c80/package.json) · [dist/engine.mjs · L4-25](https://github.com/shintuken/Badminton_game/blob/c0bc370b477e16810579e2792357382e8ff83c80/dist/engine.mjs#L4-L25) · [dist/engine.mjs · L187-188](https://github.com/shintuken/Badminton_game/blob/c0bc370b477e16810579e2792357382e8ff83c80/dist/engine.mjs#L187-L188) · [dist/game.mjs · L1476](https://github.com/shintuken/Badminton_game/blob/c0bc370b477e16810579e2792357382e8ff83c80/dist/game.mjs#L1476) · [dist/flow.mjs](https://github.com/shintuken/Badminton_game/blob/c0bc370b477e16810579e2792357382e8ff83c80/dist/flow.mjs) · [dist/tutorial.mjs](https://github.com/shintuken/Badminton_game/blob/c0bc370b477e16810579e2792357382e8ff83c80/dist/tutorial.mjs)

## Kiểm tra tiếp theo

Ghi lại một trận từ chọn chế độ đến màn kết quả. Xem [bộ ca kiểm thử](QA_CHECKLIST.md) và [sai lệch](../handoff/KNOWN_ISSUES.md).
