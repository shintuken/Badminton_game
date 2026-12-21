# Shuttle Legends — Staging hotfix AV-DIVE (21/12/2026)

## Phạm vi và Sync Task
- SND-001/002 — Update Sound + Fix Bug: chồng BGM menu/fight, bật/tắt, chỉnh BGM/SFX/voice/khán giả.
- BUG-001 — Fix Bug: giật ngang viewport lúc ROUND/START, ổn định resize; mobile vẫn dùng touch guard cho gameplay.
- LOG-001/002 — Update Logic: đồng nhất RescueMatch online/offline, đồng bộ dive/lunge và hồi phục giữa host/guest; giữ charge thường và rescue clear không tích lực.
- DOC — Documentation: tài liệu bàn giao và regression test đi cùng commit.
- Chỉ Staging. Không sửa main, cấu hình Render hoặc Production. Loading model, animation và VFX là task riêng.

## Nguyên nhân và cách sửa
- Hai clip iPhone có menu/fight phát cùng lúc. HTMLAudio.volume có thể không thay đổi/readback=1 trên iOS; logic crossfade cũ không pause track. Dùng WebAudio AudioBufferSource duy nhất cho BGM, GainNode cho từng bus, dừng track cũ trước khi mở track mới, bảo vệ async decode; mute/slider tác động ngay. Tab ẩn dừng BGM và âm thanh; split-screen hai trình duyệt độc lập chưa bảo đảm chỉ một nguồn.
- Giật ngang 56 px lặp 9 lần ở đoạn intro. Loại bỏ thay đổi viewport meta khi vào trận trên mobile, scale toàn banner; giữ fade/timing. Resize dùng khung world, bỏ cập nhật canvas trùng, giữ force resize khi đổi quality; modal cho phép kéo slider. Cần QA iPhone/Edge thực tế để xác nhận nguyên nhân và hiệu quả.
- Online trước đây dùng Match thay vì RescueMatch. Chọn RescueMatch cho host/guest, relay dive/lunge, lưu trạng thái rescue và nội suy khi hồi phục. Không đổi config cân bằng, quy tắc charge/hit thông thường hoặc tài sản nhạc.

## Sync Report và kiểm thử
Chạy từ thư mục gốc:
```sh
node test-hotfix-audio.mjs
node test-hotfix-settings-layout.mjs
node test-hotfix-online-rescue.mjs
```
- Audio 36/36 mỗi nhánh (AudioContext/DOM mock), Settings/Layout 13/13 PC, 19/19 mobile; Rescue 30/30 mỗi nhánh. Tổng 164/164. Đã kiểm cú pháp module, git apply --check trên base tương ứng. Bản ghi trước sửa tái hiện overlap/mute với volume readback=1.
- Test thiết bị thật còn pending: mở Safari iPhone, vào đấu bot, nghe chuyển menu/fight; chỉnh BGM 0/30/100%, toggle, SFX/voice/khán giả; bắt đầu 3 trận kiểm giật; so sánh diving Online hai máy và Offline.
- Web Audio decode OGG, gesture unlock, frame pacing cần thực nghiệm. Không kết luận hết bug trên thiết bị thật chỉ từ test mock.
- Rollback nếu QA fail: revert commit hotfix trên chính nhánh Staging (không force-push, không sửa main). PM duyệt riêng nếu muốn đưa Production.
Base: feature/mobile 8b644b231bedad7c5f34b15c5f78fbc6e571457a.
