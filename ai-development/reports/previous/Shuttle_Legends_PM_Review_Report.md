# Shuttle Legends – Sync Report, 21/12/2026

## Phạm vi và trạng thái

- PC: develop @ c0bc370b477e16810579e2792357382e8ff83c80.
- Mobile: feature/mobile @ 8b644b231bedad7c5f34b15c5f78fbc6e571457a.
- Agent Update Sound đối chiếu thêm main @ 2f843841f983ec230ded43e0d02b411219fc19c8.
- Đã sửa cục bộ hai bản game.mjs, tạo patch riêng theo nhánh. Chưa ghi GitHub, chưa merge, chưa deploy, chưa xác minh SHA đang phục vụ Production/Staging.
- Hai nhánh có engine, rescue-engine, charge-config, gd-config, lab-balance và charge-feel giống nhau từng byte. Đổi phần chọn engine/sự kiện online, không cân bằng lại J/K/L.
- Không phát sinh thay đổi nhạc, render hoặc model trong patch này.

## Sync Task / Sync Report

| Mã | Agent phụ trách | Yêu cầu | Trạng thái |
|---|---|---|---|
| LOG-001 | Update Logic | Đồng nhất Diving/Lunge Offline và Online | Patch cục bộ, test logic đạt |
| LOG-002 | Update Logic | Hồi quy tích lực, cứu cầu | Test logic đạt, giữ cân bằng hiện hành |
| SND-001 | Update Sound | BGM/SFX mobile lặp | Đã kiểm module âm thanh, cần nghe đối chứng thiết bị |
| BUG-001 | Fix Bug | Giật đầu trận Edge | Khoanh vùng; chưa tái hiện Edge |
| BUG-002 | Fix Bug + Update Visual | Loading vào game thiếu model | Tái hiện theo kiểm thử hàm loading; cần patch riêng |
| VIS-001 | Update Visual | Inventory và brief animation | Brief sẵn sàng, cần QA hình ảnh |
| VIS-002 | Update Visual | Inventory và brief VFX | Brief sẵn sàng |
| DOC-001 | Documentation | Handoff, bằng chứng, quản lý conflict | Đã tạo bộ tài liệu review, chưa cập nhật file quản trị trên repo |

## LOG-001/002 – Diving và tích lực

Trước sửa, start() chọn Match (không có dive/lunge) cho Online, RescueMatch cho Offline (trừ tutorial). Online còn thiếu relay dive/lunge. Sau sửa, cả host và guest khởi tạo RescueMatch, host vẫn giữ quyền mô phỏng trận, truyền trạng thái và sự kiện rescue. Guest nội suy vị trí theo snapshot khi đang cứu cầu, không tự áp thêm rescueSlide. Giữ điều kiện dự đoán touch sẵn có của mobile. Không thay server protocol hoặc các số cân bằng. Không ghép client cũ và mới vào cùng phòng khi triển khai.

Diving cần dash đúng hướng, cầu đến trong cửa sổ 0,42s, ngoài tầm chuẩn tối đa thêm 0,95, không quá cao, đủ thể lực; phải bấm J/K; tiêu 8 thể lực, hồi phục 0,74s. Lunge khi di chuyển tới cầu ngoài tầm một đoạn ngắn, tối đa thêm 0,38. Rescue trả cầu clear phòng thủ Good, không Perfect/Smash/Ultimate. J/K đang tích lực nếu lướt sẽ bị hủy theo thiết kế. Nếu giữ J/K khi cứu hợp lệ, auto contact sau ngưỡng 0,085s hoặc khi nhả nút; sau hit phải hết charge và pending. L vẫn là ultimate, Kael tự kích khi đủ nộ và smash hợp lệ.

J tối đa 0,75s, K tối đa 0,9s; J nhẹ đến 25% là bỏ nhỏ/net, cao hơn là phông sâu dần. Không tăng thời gian giữ hay nới hitbox để tránh phá game feel. Online cố định config mặc định, Offline có quyền chỉnh.

### Kiểm thử
- node --check cả game.mjs: đạt.
- 30 ca mới mỗi nhánh (2 slot, J/K, giữ/nhả, lunge, sai hướng/quá tầm/quá cao/hết cửa sổ/thiếu thể lực/không bấm, tích lực thường, dash hủy, guest input từ chính applyGuestActions, serialize snapshot, chọn relay): đạt 60/60.
- test-v4102-j.mjs chạy PC: đạt 648 ca depth/preview/quỹ đạo J và các ca buffer/K.
- test-v411-online-visual.mjs PC: đạt 12 kiểm tra sân mirror, 10 kiểm tra cinematic freeze/resume, validation cut.
- test-v40-online.mjs PC chạy server cục bộ: đạt phòng, relay, reconnect, thời gian grace, static hosting.
- Test loading thật bằng hàm trích nguyên văn từ game, model promise trì hoãn: cả 2 nhánh kết thúc theo timer hoặc Skip khi model chưa xong.
- git apply --check theo từng bản gốc: đạt.
- Test engine / server không thay thế test WebGL và cảm giác đánh. Chưa có thiết bị Mobile thật và Edge, chưa đo RTT hoặc fps trực tiếp. Cần QA host/guest bằng hai máy cùng build, với RTT 0/80/150ms, J/K chạm/giữ, dash, tất cả 5 hero, reconnect trong rescue, rematch, cả offline và tutorial.

## BUG-001 – Khựng đầu trận Edge

Chưa xác nhận đây là bug riêng Edge. Code có intro chủ ý ROUND 1,5s + START 0,8s (xem FLOW_BALANCE), trong thời gian này bị khóa điều khiển. Phân biệt không điều khiển được trong intro với hình ảnh rớt khung hình. Nghi ngờ các tác vụ dồn vào frame đầu: loadVenue() gọi ensureAudience(), thay layout sân, reset cache renderer; game loop bỏ qua render sân khi chưa có match; model GLB và clip đi vào scene bất đồng bộ. resetShow() đã gọi resetCamera() sau loadVenue(), vì vậy chưa có căn cứ quy trách nhiệm camera cũ. Shader compile, upload texture, giải mã model hoặc GC cần số liệu.

Test cần thiết: Edge và Chrome cùng máy, cache nguội/ấm, 2 lần vào trận, effects bật/tắt, audience bật/tắt, offline/online. DevTools Performance record từ bấm start đến 5s sau START, đánh dấu thời gian init model, loadVenue, frame đầu, frame time p95, số frame >50ms, long task và GPU nếu có. So sánh giới hạn fps/driver hardware acceleration, không đổi settings người dùng mặc định. Nếu spike ở tài nguyên, chuyển chuẩn bị scene, decode/upload, compile trước khi kết thúc loading; nếu lag do intro, giữ thông báo rõ và kiểm tra timing. Mục tiêu đề xuất sau warmup: không có frame >50ms đầu rally do tải model, không mất input đầu tiên. Chưa sửa vì chưa có trace/repro Edge.

## BUG-002 – Loading mobile

initial-loading.mjs chờ CSS, ảnh, font và import game. Không chờ GLB hero. scheduleWarm() bỏ qua khi initialLoading tồn tại; prefetch nền có thể bị giới hạn đường truyền hoặc data saver. start() tạo hai model và lấy glbReady. loadingScreen() gọi void Promise.allSettled(pending), sau đó đóng overlay theo timer 2s hoặc Skip. heroModel hiển thị basic rig trước, chèn GLB sau khi GLB + companion animations sẵn sàng. Lỗi tải có thể về null và modelPool vẫn giữ cache. Hàm test-loading-behavior.mjs tái hiện đúng điều kiện này.

Đề xuất tách hai giai đoạn:
1. Initial loading: tài nguyên bắt buộc của menu, shader/renderer cơ bản; tải ưu tiên model mặc định và shared anim nếu ngân sách thiết bị cho phép. Hiện hero riêng ~1,4–4,9MB, shared_anim 3,8MB, dive anim ~0,77MB; tải cả 5 cùng lúc tốn dữ liệu, nguy cơ vượt cache 12MiB và RAM sau giải mã.
2. Loading VS trước mỗi trận: chờ model của đúng 2 tướng + rig/vợt + animation thiết yếu và sân, chuẩn bị render frame trước khi mở sân. Progress gắn với tài nguyên thật, minh bạch phần nào đang tải. Skip chỉ bỏ animation giới thiệu khi tài nguyên bắt buộc đã sẵn sàng. Nếu lỗi, show retry và cho phép fallback có thông báo rõ, xóa cache lỗi trước retry.
3. Online cần handshake ready theo model của cả 2 peer hoặc đồng bộ chính sách fallback; không để host tính điểm trong khi guest loading. Làm patch riêng để giữ protocol. Goal: không hiển thị model placeholder ngoài ý muốn khi START; đo network chậm/offline, thiết bị ít RAM, 5 hero, reconnect, skip.
4. Build staging để đo TTI và thời gian VS; chỉ tải phần cần thiết cho trận. Không bắt người chơi đợi tất cả 5 hero trước menu.

## Quản lý conflict và handoff

- Agent PM giữ 1 lock duy nhất cho dist/game.mjs trên từng nhánh (cả Logic và Visual chạm file này). Agent Sound có thể đọc music/sfx độc lập; thứ tự review: logic -> sound -> loading/perf -> animation -> VFX.
- Patch chỉ gồm 3 vị trí của game.mjs; trước áp dụng kiểm tra HEAD và git diff; nếu branch đã thay đổi từ base SHA, rebase/review 3 vị trí, chạy lại regression. Không cherry-pick nguyên game.mjs giữa mobile/PC.
- Từ root của checkout đúng nhánh, chạy `git apply --check <path>/online-rescue.patch`, rồi `git apply <path>/online-rescue.patch` sau khi xác nhận không trùng thay đổi chưa commit. Chạy `node <path>/tests/test-online-rescue.mjs .` và `node <path>/tests/test-loading-behavior.mjs .` (loading test mô tả lỗi hiện tại, sửa BUG-002 cần cập nhật kỳ vọng). Chạy các test gốc của repo.
- Khi tích hợp thực tế, cập nhật MASTER_BACKLOG / AGENT_LOCK / RELEASE_LOG và changelog kỹ thuật ở cùng commit; chỉ phát hành sau staging QA và PM duyệt. Hiện không có lock trên GitHub vì chỉ làm cục bộ.
- Không gán nhãn Done/released cho lỗi chưa QA thiết bị thật. Không sửa source production hoặc deploy.
