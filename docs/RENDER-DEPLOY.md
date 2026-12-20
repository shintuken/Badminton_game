# SHUTTLE LEGENDS – Quy trình triển khai Staging trên Render

## Môi trường
- Repo: shintuken/Badminton_game
- Branch Staging: develop (không merge main để triển khai Staging).
- Service: Badminton_game
- URL: https://badminton-game-k17c.onrender.com
- Start Command hiện tại: `node server.mjs`.
- Build Command hiện tại: `node --check server.mjs`.
- Cấu hình Auto Deploy hiện tại: On Commit.

## Quy trình mỗi bản cập nhật
1. Kiểm thử: `npm test`.
2. Commit và push lên origin/develop; chỉ commit tại máy local chưa kích hoạt deploy.
3. Render phải tự tạo deploy cho commit mới, không gọi manual deploy nếu đã thấy deploy tự động.
4. Kiểm tra SHA và trạng thái live trong Render Dashboard, sau đó kiểm tra phiên bản và gameplay trên URL Staging.
5. Chỉ báo hoàn thành khi xác nhận bản mới live. Không thay đổi main hoặc Production.

## Thiết lập một lần nếu Auto Deploy không hoạt động
- Trong Render Dashboard, kiểm tra service Settings > Build & Deploy: repo qua GitHub đã kết nối, branch develop, Auto-Deploy On Commit, không có build filter loại trừ thay đổi.
- Nếu service được tạo bằng Public Git Repository URL thay vì GitHub được kết nối, Render không hỗ trợ auto-deploy theo push cho nguồn đó. Kết nối credential GitHub trong Account Settings > Git Deployment Credentials và kiểm tra quyền repo. Nếu không thể sửa nguồn trên service hiện tại, cân nhắc GitHub Actions deploy hook lưu trong GitHub Actions secret hoặc chuyển nguồn sau khi phê duyệt; không tạo service mới khi chưa có quyết định.
- Đề xuất sau khi xác minh test suite: Build Command `node --check server.mjs && npm test`; Health Check Path `/`. Chỉ áp dụng trong Dashboard sau khi test đạt.
- Không đưa deploy hook, API key hay token vào source/log/chat.
- Kiểm tra Events và deploy logs khi không có bản cập nhật; manual Deploy latest commit chỉ dùng để khôi phục tiến độ.

Tài liệu: https://render.com/docs/deploys ; https://render.com/docs/git-provider ; https://render.com/docs/web-services

Ghi chú: Tài liệu này đồng thời là commit kiểm chứng trigger Auto Deploy; không sửa gameplay hay asset.
