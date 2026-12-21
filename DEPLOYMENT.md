# Quy trình deployment — SHUTTLE LEGENDS

## K17 (live)
- URL: https://badminton-game-k17c.onrender.com
- Repository: shintuken/Badminton_game
- Branch: develop
- Render: Auto Deploy — On Commit; không có bộ lọc đường dẫn.
- Runtime: Node.js; khởi động bằng `npm start` (`node server.mjs`).

## Quy trình phát hành
1. Pull develop mới nhất; kiểm tra diff và giữ bản backup/commit trước khi sửa.
2. Kiểm thử cục bộ: `npm test`, `npm run test:charge`, `npm run test:tutorial`, `npm run test:loading`; thêm các nhóm test lab/visual phù hợp phạm vi thay đổi.
3. Commit và push lên develop sau khi nội dung được duyệt. Chỉ commit/push bản sẵn sàng phát hành lên develop vì K17 theo nhánh này.
4. Kiểm tra Render Events: deployment mới phải có SHA đúng với commit trên GitHub, trigger tự động và trạng thái Live. Không gọi deploy tay nếu đã có deployment tự động.
5. Smoke test trực tiếp K17: loading ở phiên mới, menu, hướng dẫn, luyện tập và online; đối chiếu phiên bản hiển thị.
6. Nếu không nhận được sự kiện push, kiểm tra liên kết GitHub, quyền repo, branch và build filters; ghi lại SHA/trigger. Chỉ kích hoạt deploy tay khi xác nhận luồng tự động bị bỏ lỡ. Không đưa deploy hook/API key vào repository.
7. Nếu lỗi nghiêm trọng, chọn rollback tới deployment ổn định trên Render hoặc revert commit trên GitHub, sau đó kiểm tra lại SHA và trạng thái Live.

## Mốc xác minh 21/12/2026
- V4.11.3 (f1f4726): đã deploy thành công lên K17, xác nhận initial loading, menu luyện tập, hội thoại Lyra và tạo/vào phòng online không mật khẩu.
- Auto Deploy đang bật; các deployment trước đây có trigger API. Commit tài liệu này dùng để kiểm tra sự kiện push tự động, không thay đổi gameplay/assets.
