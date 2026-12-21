# Chạy trên máy cá nhân

## AV-DIVE · 21/12/2026 — Cập nhật theo V3

Nguồn: [PC Staging `f694167`](https://github.com/shintuken/Badminton_game/blob/f694167254690dbf826916d3123c4b4a48750e38/HOTFIX-AUDIO-VIEWPORT-CHANGELOG.md) · [Mobile Staging `15f4c33`](https://github.com/shintuken/Badminton_game/blob/15f4c3347ae006c3b1c70a4831d291cf4849c501/HOTFIX-AUDIO-VIEWPORT-CHANGELOG.md) · [Agent 01](../reports/V3-DRY/01_FIX_BUG.md) · [Agent 02](../reports/V3-DRY/02_UPDATE_LOGIC.md) · [Agent 04](../reports/V3-DRY/04_UPDATE_SOUND.md) · [Agent 05](../reports/V3-DRY/05_DOCUMENTATION.md). SHA theo xác minh PM ở lượt triển khai trước; lượt V3-DRY không truy vấn lại GitHub/Render hoặc test thiết bị.

Xác minh `git status`, branch và HEAD trước khi chạy; PC dùng develop, Mobile dùng feature/mobile. Xem SHA theo [Triển khai](DEPLOYMENT.md), không checkout/merge nhánh main chỉ để thử hotfix. Hướng dẫn lệnh cũ vẫn gắn baseline DOC-001; kiểm package.json ở candidate nếu cần.

Lệnh regression AV-DIVE mới ở thư mục gốc của repo:
```sh
node test-hotfix-audio.mjs
node test-hotfix-settings-layout.mjs
node test-hotfix-online-rescue.mjs
```
Cả ba đã chạy lại trên snapshot cục bộ bằng Node; không phải E2E Safari/Edge. Nếu đang dùng bộ ZIP tài liệu thì không có full source/asset, không giả định chạy server game trực tiếp được. Lấy source có quyền từ repo đúng SHA và kiểm asset. Xem [QA](QA_CHECKLIST.md).

---

## Lịch sử V2 — DOC-001 / LOG review

Các mục sau giữ nguyên kết quả audit baseline cũ; nếu khác phần AV-DIVE phía trên, dùng đúng SHA khi đối chiếu, không coi lịch sử là mô tả bản Staging mới.

**DOC-001 · Agent 05 · 21/12/2026**  
[develop · c0bc370b47](https://github.com/shintuken/Badminton_game/tree/c0bc370b477e16810579e2792357382e8ff83c80/) · Đọc mã tĩnh. Chưa chạy game hoặc kiểm thử thiết bị.

## Điều kiện

Cần bản source có server.mjs, package.json và dist/ cùng commit. ZIP tài liệu không chứa game. Node.js từ 18 theo engines. package.json không khai báo dependencies ngoài hoặc script build. Các lệnh dưới đây dành cho bản sao local đã có sẵn.

```sh
git rev-parse HEAD
node --version
node --check server.mjs
npm start
```

So HEAD với SHA đầu trang. npm start gọi node server.mjs. Khi không đặt PORT, server lắng nghe cổng 8000 trên 0.0.0.0. Mở http://localhost:8000/ trên máy kiểm thử. Nếu cổng bận, đặt PORT khác trong môi trường rồi chạy lại. Dừng bằng Ctrl+C.

## Kiểm tra sau khi mở

Chờ qua màn tải, chọn tướng, bắt đầu một trận, giao cầu và thử quay về menu. Với Online, mở hai phiên trình duyệt và xác nhận kết nối /ws. Có thể dùng python3 -m http.server 8000 --directory dist để xem offline, nhưng cách này không cung cấp backend phòng. Khi kẹt tải, kiểm tra request module, GLB và trạng thái lỗi trước khi thử lại.

Các lệnh được trích từ cấu hình, chưa thực thi. Danh sách test nằm trong QA_CHECKLIST.md.

## Đối chiếu tại commit

[package.json](https://github.com/shintuken/Badminton_game/blob/c0bc370b477e16810579e2792357382e8ff83c80/package.json) · [server.mjs · L290](https://github.com/shintuken/Badminton_game/blob/c0bc370b477e16810579e2792357382e8ff83c80/server.mjs#L290) · [README.md](https://github.com/shintuken/Badminton_game/blob/c0bc370b477e16810579e2792357382e8ff83c80/README.md) · [dist/index.html](https://github.com/shintuken/Badminton_game/blob/c0bc370b477e16810579e2792357382e8ff83c80/dist/index.html)

## Kiểm tra tiếp theo

Thử trên thư mục sạch, ghi nguyên lệnh, URL local và lỗi gặp phải. Chỉ ghi tên biến môi trường. Xem [bộ ca kiểm thử](QA_CHECKLIST.md) và [sai lệch](../handoff/KNOWN_ISSUES.md).
