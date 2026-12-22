# LOG-003-REVERT — Hoàn tác giao cầu PA1

Task: LOG-003-REVERT
Target: STG-MOBILE (feature/mobile)
Test: PASS — kiểm thử cục bộ tại baseline AV-DIVE; QA trình duyệt/thiết bị thật và Online hai máy NOT RUN. Xem ghi nhận chi tiết bên dưới.
Handoff: PM đối chiếu các blob hoàn tác, xác nhận backup và đúng SHA ứng viên/deploy Staging. Thanh kiểm thử lại cách giao cầu cũ, tutorial, rally, âm thanh, viewport, Diving; không đưa Main trong lượt này.

## Phạm vi

- Mục tiêu: khôi phục gameplay trước PA1 trên STG-MOBILE; branch HEAD PA1 tại lúc audit: 4f4dec53399a5f6f748b3d963b2b46cce47baf64; nguồn khôi phục AV-DIVE: 15f4c3347ae006c3b1c70a4831d291cf4849c501.
- Backup yêu cầu: backup/pre-pa1-revert-20261222-mobile, trỏ đúng 4f4dec53399a5f6f748b3d963b2b46cce47baf64. PM xác minh backup trước khi cập nhật nhánh.
- Khôi phục các blob trước PA1 của dist/engine.mjs, dist/game.mjs, dist/tutorial.mjs, test-tutorial.mjs; mobile còn khôi phục dist/mobile-tutorial.mjs. Bỏ các test riêng cho PA1 nếu chỉ thích hợp với hành vi đã hoàn tác. Giữ LOG-003.md làm lịch sử hoặc ghi chú rollback dẫn tới file này; không viết lại lịch sử Git.
- Không chạm main (cả PROD-PC và PROD-MOBILE) hoặc Lab feature/mobile-hud-prototype-v507. Giữ hotfix âm thanh/viewport/Diving AV-DIVE, asset, HUD Mobile và những cơ chế ngoài PA1. Không sửa cấu hình Render.

## Cơ chế khôi phục

- Đặt hai người ở trung tâm sân mình (x=0, z=±4), không đổi vị trí theo chẵn/lẻ khi phát cầu. Người giao được di chuyển giới hạn quanh vị trí giao; người nhận tự do trong phần sân của mình.
- Bấm nút đánh hợp lệ để phát ngay, không có lực giao 0,8 giây; không bắt buộc giao ô chéo PA1. Luật pha cầu sau giao giữ nguyên theo AV-DIVE.
- UI quay về vùng giao cũ, bỏ tô ô nhận xanh/điểm ngắm và HUD lực giao PA1; thanh charge đánh cầu rally và điều khiển giữ nguyên. Tutorial cũ dùng thao tác chạm/bấm phát cầu, không cần học bước giao chéo PA1.
- Mọi sửa đổi có chủ ý ở bản AV-DIVE giữ nguyên, bao gồm RescueMatch Online và dừng dự đoán di chuyển khi dive/lunge.

## Bằng chứng cục bộ (trước deploy)

- Agent Logic đối chiếu GitHub: mỗi nhánh chỉ có một commit PA1 kể từ AV-DIVE; ahead 1/behind 0. Phương án restore exact parent blobs, không reset/force-push.
- Agent Fix Bug chạy 3 bộ hotfix chuẩn trên AV-DIVE: PC 13 settings + 36 audio + 30 rescue; Mobile 19 + 36 + 30; tổng 164/164 PASS. Kiểm thử hành vi giao cũ 24/24 mỗi nhánh PASS.
- Agent Visual kiểm reverse patch so với parent: cả 5/5 nội dung file UI/tutorial khớp byte. Đây là kiểm thử mã cục bộ, không phải trình duyệt thật.
- QA thiết bị: Edge/Chrome PC, Safari iPhone, điều khiển thật, âm thanh thực, WebGL và Online hai máy đều NOT RUN. QA rộng và xác minh commit/deploy tích hợp cuối do PM ghi tiếp.

## Phát hành và kiểm thử lại

Staging STG-MOBILE: https://badminton-game-mobile-staging.onrender.com/. Trạng thái trước tích hợp: rollback đã được chuẩn bị, QA thiết bị còn pending. PM ghi candidate commit, backup ref, kiểm SHA live và kiểm file/module sau deploy; không tuyên bố rollout thành công dựa trên PASS cục bộ. Nếu lỗi, bảo toàn backup và trình Product Owner phương án hoàn tác/revert thêm commit phù hợp, không force-push. Production không thay đổi.

## Bổ sung QA trước commit
- Backup refs đã xác minh đúng SHA PA1. 48 focused serve scenarios, 164 hotfix cases, tutorial 7 bước/graduation, 1.296 J-charge cases và WS localhost PC/Mobile đều PASS. Kiểm tra Mobile HUD/polish/icons/optimize/tutorial/graduation PASS. Test rộng còn thiếu fixture asset ở bản sao cục bộ; legacy Mobile test-v500-mobile.mjs:82 kỳ vọng meta viewport cũ, trái với hotfix hiện tại; đã tồn tại tại baseline. Không thay đổi hotfix để chiều theo test cũ. QA Edge/iPhone/Online 2 thiết bị thật còn pending.
