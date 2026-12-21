# Agent 01 — Fix Bug | SYNC REPORT V3-DRY-01

- Ngày: 21/12/2026 (Asia/Ho_Chi_Minh).
- Agent thực thi thật: Agent Fix Bug (phiên độc lập `Agent-01`).
- Task: rà soát độc lập hotfix viewport/settings, regression test và trao đổi liên mảng; chỉ đọc mã nguồn local và ghi báo cáo này.
- Baseline: snapshot `hotfix_combined/develop` (hotfix từ c0bc370b) và `hotfix_combined/mobile` (hotfix từ 8b644b2), đã tích hợp Staging trước lượt này; commit PC f694167, Mobile 15f4c33 theo lịch sử PM. Không đọc lại GitHub/Render trong task này, không xác nhận lại trạng thái live mới nhất.
- Không cấp lock ghi code; không sửa game, repo, deploy hay Production.

## Phân tích và bằng chứng

| Hạng mục | Vị trí trong snapshot mobile | Kết luận |
|---|---|---|
| BUG-001 — giật viewport | `dist/mobile-controls.mjs:38–66`, `dist/mobile.css:322–323,513–515` | Bỏ ghi lại meta viewport khi vào trận; ngăn pinch/gesture và double-tap có phạm vi gameplay thay vì toàn app; modal không bị chặn theo điều kiện game. |
| Animation đầu trận | `dist/game.mjs:528–539` | Hủy animation cũ, chỉ fade opacity, giữ thời lượng ROUND 1.5 s / START 0.8 s mặc định. Không thay đổi nhịp engine. |
| Resize canvas | `dist/game.mjs:951–959`, `dist/style.css:1,206` | Đo #world, bỏ resize lặp cùng kích thước, dùng setSize(w,h,false), force resize khi đổi quality; CSS canvas 100%, app overflow hidden. Aspect/fov branching giữ nguyên theo thiết kế. |
| SND-002 — Settings | `dist/game.mjs:378–390,406–416,1691–1692` | BGM toggle/slider dùng một handler, lastMusic giữ mức dương, volume/stands sync mixer. Mute hiệu ứng dừng voice/crowd và speech. BGM độc lập master effects. |
| BUG-002 — model/loading | `dist/game.mjs:1063–1067,1493–1527`, `dist/initial-loading.mjs` | Task riêng chưa fix. Loading VS gom pending ảnh/GLB nhưng gọi void Promise.allSettled; đợi timeout hoặc skip, không đợi GLB hoàn tất. Initial loader tải UI/font/module, không có gate model; prefetch lobby theo picks. Bàn giao Agent 03. |

Bản vá có giải pháp hợp lý theo clip cũ, nhưng viewport/resize thực tế và root cause Edge/iOS chưa được xác nhận trên thiết bị. Cần phân biệt "đã sửa code" với "bug đã hết".

## Test độc lập

Chạy trực tiếp, không thay đổi các snapshot:

```sh
node [artifact riêng]/SL_Mobile_Hotfix/tests/test-settings-layout.mjs hotfix_combined/develop
node [artifact riêng]/SL_Mobile_Hotfix/tests/test-settings-layout.mjs hotfix_combined/mobile
node --check hotfix_combined/develop/dist/game.mjs
node --check hotfix_combined/mobile/dist/game.mjs
node --check hotfix_combined/develop/dist/audio-mixer.mjs
node --check hotfix_combined/mobile/dist/audio-mixer.mjs
```

| Kiểm thử | PC | Mobile |
|---|---|---|
| Settings handlers mock (BGM toggle/restore, slider, mute SFX, stands) | PASS | PASS |
| Banner chỉ fade / 1500ms, 800ms | PASS | PASS |
| Resize trùng, đổi kích thước, force resize | PASS | PASS |
| Zoom guard không rewrite meta, pinch/gesture chỉ vùng game, CSS slider | N/A | PASS |
| Tổng số assertions theo nhóm test | **13/13 PASS** | **19/19 PASS** |
| Cú pháp game.mjs, audio-mixer.mjs | PASS | PASS |
| Native slider Safari, Edge/iOS frame pacing, orientation, online 2 máy | NOT RUN | NOT RUN |

Giới hạn: test dùng New Function trích handler và mock DOM/renderer, mô phỏng event. Không chứng minh layout DOM thật, Safari native gesture, GPU/WebGL2, timing requestAnimationFrame hoặc ảnh hưởng model decode/compile. Chưa đo frame time, visualViewport hay scroll trên thiết bị.

## Sync Task và trao đổi Agent thực tế

- **Agent 01 ↔ Agent 02 Logic**: Fix Bug yêu cầu không thay engine timing/rescue charge, kiểm tra phụ thuộc viewport, touch input, ROUND/START. Logic phản hồi đã chạy 30/30 mỗi nhánh (60/60), không thấy phụ thuộc engine trực tiếp viewport/camera.aspect; giữ event host/guest, p.diving/p.lunging/rescueSlide, recovery, touchAllowed/flow.stage guard. Fix Bug bàn giao kết quả 13/19 mock; thống nhất chưa chạy input Online UI/RTT thật. Yêu cầu QA phối hợp: touch trong ROUND/START/recovery/dive, mở Settings lúc online không kẹt input.
- **Agent 03 Visual → Agent 01**: Visual yêu cầu contract giữ ROUND 1.5 s, START 0.8 s, fade-only, không đổi camera/gameplay; nếu còn shift lấy visualViewport + bounding rect. Fix Bug xác nhận patch đáp ứng, aspect/fov giữ như cũ; nguy cơ orientation/browser URL bar/canvas backing store; model fallback/ready timeout thuộc Visual. Không chỉnh file chung.
- **Agent 04 Sound ↔ Agent 01**: Sound đề xuất giữ #bgm setMusicLevel, #volume syncAudioLevels, #stands crowd=master×stands. Fix Bug phản hồi mock khôi phục .17 sau toggle, volume=0 gọi silence/stopVoice/speech cancel, modal không bị preventDefault; yêu cầu Sound audit codec, retry, visibility, tab độc lập. Sound phản hồi 36/36 mỗi nhánh trên mock, lastMusic giữ mức dương; musicStarted là ý định/gesture chứ không thực sự xác minh audio chạy, UI có thể hiển thị Tắt nhạc dù resume/decode thất bại. BGM không phụ thuộc master effects; hai trình duyệt đồng foreground không khóa lẫn nhau.

Các trao đổi trên là thông điệp trực tiếp giữa các phiên Agent, không phải mô phỏng vai trò. Mỗi Agent chỉ ghi báo cáo riêng.

## Handoff / việc tiếp theo

1. PM ghi BUG-001 và SND-002 là Staging QA (code đã triển khai; QA thiết bị thật chưa đạt/không chạy), không đóng bug chỉ dựa vào mock.
2. Test iPhone Safari: mở 1 tab, vào 3 trận, chuyển ngang/dọc, kéo slider ngay lúc gameplay pause qua Settings, về menu, resume tab. Nếu lỗi ghi frame time (p50/p95), visualViewport width/height/offset/scale, #world/canvas bounding rect, số resize/giây và timeline banner; so với screenshot/clip. Test Edge riêng trên máy có lỗi.
3. Agent Logic cùng Fix Bug kiểm điều khiển touch/Online khi zoom lock và modal thay đổi; lưu trace input/host state. Agent Sound kiểm native AudioContext, OGG decode và background/foreground, điều phối feedback lỗi âm thanh.
4. Agent Visual/BUG-002 xử lý model ready/fallback trước vào trận như task độc lập; Player phải thấy model hoặc trạng thái loading rõ; tránh chờ vô hạn/đổi nhịp host/guest. Agent 05 cập nhật tài liệu và backlog theo bằng chứng.
5. Không cấp quyền ghi/deploy; khi tái hiện bug hoặc có scope mới, PM cấp lock theo file/contract và SHA, không sửa song song game.mjs.

**Kết luận:** V3-DRY-01 REVIEW, 32/32 regression mock PASS, không conflict được phát hiện trong phạm vi đọc. Thiết bị thật vẫn NOT RUN.

### Bổ sung Sync Agent Sound (nhận trực tiếp sau report)

Sound kiểm ffprobe local: menu/fight/clutch là Vorbis 48 kHz stereo (36.92/28.24/26.48 giây), chưa có bằng chứng Safari decode; patch retry sau 3 giây nếu fetch/decode lỗi, chưa có fallback codec khác. Mock test bao gồm late decode và pagehide/pageshow. Giữ native Safari lifecycle/codec trong checklist NOT RUN; chưa mở task sửa codec trước khi tái hiện hoặc có yêu cầu PM.
