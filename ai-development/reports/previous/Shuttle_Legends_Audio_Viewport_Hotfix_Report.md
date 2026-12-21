# Shuttle Legends — Hotfix âm thanh và giật viewport (21/12/2026)

## Agent PM — Sync Report

| Task | Agent | Trạng thái |
|---|---|---|
| SND-001 | Update Sound / Fix Bug | Xác nhận lỗi chồng BGM từ 2 clip, đã sửa cục bộ |
| SND-002 | Update Sound / Fix Bug | Sửa bật/tắt BGM, âm lượng BGM/SFX/voice/khán giả, cài đặt cảm ứng |
| BUG-001 | Fix Bug | Xác nhận giật toàn viewport trong intro, sửa các đường gây overflow/relayout, cần QA iPhone |
| LOG-001/002 | Update Logic | Giữ bản Diving/tích lực đã test, có patch kết hợp cho develop và feature/mobile |
| BUG-002 | Fix Bug / Visual | Loading model là task riêng, chưa sửa ở hotfix này |
| DOC-001 | Documentation | Hoàn thành report, test và hướng dẫn tích hợp |

**Sửa cục bộ, đã kiểm thử logic và server routing. Chưa commit GitHub, chưa deploy Staging/Production, chưa kiểm trên iPhone thật.**

## 1. Bằng chứng âm thanh

Hai video người dùng gửi ngày 21/12/2026:
- 23-18-31: 29,637s, menu → chọn tướng → VS → ROUND/START.
- 23-19-12: 8,103s, đang đánh với CPU.

Hai video ghi âm AAC stereo 44,1 kHz, video 1106×512, 30 fps; URL Production trong thanh địa chỉ. Đối chiếu ba OGG trên main và feature/mobile. Giải mã mono 8 kHz, lọc 180–3200 Hz, dùng tương quan chuẩn hóa với bản nhạc và lấy residual sau khi trừ mẫu khớp tốt nhất. Nhạc menu lặp motif nên nhiều vị trí cùng khớp, không dùng kết quả để đếm chính xác số phiên/tab.

| Clip / mốc giây | Kết quả |
|---|---|
| 23-18-31, 25–28s | Nhạc menu vẫn khớp r khoảng 0,87–0,98 sau khi bắt đầu trận; residual khớp fight ở offset 0,06 → 3,06s, r khoảng 0,39–0,85. |
| 23-19-12, 0–6s | Menu vẫn khớp rõ r 0,84–0,98; residual có fight chạy liên tục từ offset 15,99 → 21,99s, r 0,41–0,94. |

**Menu và fight thực sự phát đồng thời trong thời gian thi đấu.** Thời gian vượt xa đoạn crossfade dự kiến. Không thể xác định số tab từ file ghi âm. Mô phỏng sau chứng minh chỉ một phiên cũng đủ gây lỗi.

### Nguyên nhân gốc

music.mjs cũ tạo 3 HTMLAudio. Mỗi 60ms giảm volume track cũ, chỉ pause khi readback volume bằng 0. Trên iOS có hạn chế lập trình HTMLMediaElement.volume; [tài liệu chính thức Apple](https://developer.apple.com/library/archive/documentation/AudioVideo/Conceptual/Using_HTML5_Audio_Video/Device-SpecificConsiderations/Device-SpecificConsiderations.html) ghi rõ readback có thể luôn là 1. Trong mô hình readback=1, Menu không bao giờ pause, Fight bắt đầu chồng; chỉnh nhạc 0 cũng không dừng nguồn. stands.mjs cũ dùng cùng cơ chế HTMLAudio.volume. SFX/voice vốn dùng Web Audio nhưng mức tổng chỉ được nhân lúc phát, kéo slider không điều chỉnh nguồn đã phát; GD preview còn fallback .8/.85 khi volume=0. Mobile CSS đặt touch-action:none lên toàn bộ app lúc có HUD, có thể cản trở thao tác modal; clip không quay cảnh cài đặt nên chưa xác nhận lỗi thao tác cảm ứng trực tiếp.

### Thay đổi

- Một AudioBufferSource BGM hoạt động trên một phiên; dùng AudioContext chung với SFX, GainNode riêng cho BGM.
- Đổi cảnh dừng track cũ trước khi mở track mới. 0% tắt ngay; 1–100% cập nhật gain. Giữ duck khi voice, giảm nhạc khi pause như cũ. Giải mã lazy, cache buffer, chống request đồng thời, không khởi động track tải muộn khi mute hoặc scene đã đổi. Giữ file nhạc và độ dài loop. Khi trở lại tab, bài được mở lại theo cảnh hiện hành, có thể bắt đầu lại đầu bài.
- visibilitychange/pagehide dừng BGM, giảm bus SFX/khán giả về 0 và dừng voice/cheer; pageshow/gesture khôi phục thiết lập. Không bảo đảm đồng bộ nếu hai ứng dụng trình duyệt độc lập cùng ở foreground (split-screen).
- audio-mixer.mjs quản lý gain SFX/voice và khán giả theo context. Cả sample/voice/tiếng tổng hợp được định tuyến. Crowd dùng chung bank cheer đã có. Gain thay đổi ngay cả nguồn đang phát. SFX master 0 tắt effect và voice, BGM độc lập; khán đài giữ công thức volume × stands.
- Đồng nhất toggle và slider, nhớ mức trước lúc tắt, cập nhật aria-pressed, title và localStorage. Preview GD không vượt master mute. Modal cài đặt không mở trong replay/loading, giữ scroll và range cảm ứng. Giữ thiết lập người dùng hiện tại.
- Không thay nội dung audio gốc, tốc độ cầu, AI hoặc gameplay trong hotfix độc lập.

## 2. Bằng chứng giật hình

Đo dịch chuyển từng cặp frame trong clip 23-18-31, đoạn 24–28,5s trên vùng court/vista ngoài banner. Có 9 lần dịch trái/phải đúng 56 pixel (5,1% chiều rộng video) ở 25,13; 25,17; 25,20; 25,70; 25,77; 26,20; 26,60; 26,63; 26,77s. Hệ số khớp vùng sân 0,94–0,98. Cùng dịch cả nền sân và UI, lề đen hai bên xen kẽ. Xảy ra trong ROUND/START trước rally nên không giống camera shake do smash. Clip 23-19-12 không có dịch ngang tương tự trong ROI sân; cần kiểm riêng frame pacing nếu còn rớt FPS.

Code có hai tác nhân đáng nghi: đổi meta viewport sang minimum-scale=1, maximum-scale=1, user-scalable=no khi matchActive và scale toàn banner ngang lên 1,35 trong intro. Cùng với setSize ghi CSS canvas mỗi resize, chúng có thể tạo relayout/overflow trong viewport-fit=cover của iOS. Bản sửa loại bỏ cả ba đường. Chưa có trace iPhone để quy duy nhất một tác nhân hay khẳng định đã hết giật trên máy thật.

- Giữ metadata viewport ổn định suốt trận; guard pinch/double-tap giới hạn vùng gameplay, modal được thao tác bình thường.
- Banner ROUND/START chỉ fade opacity, giữ 1,5s và 0,8s; app clip overflow.
- Sizing từ kích thước khung world, không ghi thêm canvas CSS, bỏ resize trùng và giữ force resize khi đổi quality. Mobile focusZoom theo camera aspect ổn định.
- Không giảm chất lượng đồ họa mặc định hay đổi thời gian intro/camera thiết kế.

## 3. Kiểm thử

| Bộ test | Kết quả |
|---|---|
| Trước sửa, HTMLAudio mô phỏng iOS volume readback=1 | Tái hiện 2 track đồng thời và mute không dừng được, 3 nhánh |
| test-audio.mjs | 36 × 3 = 108/108. Một track, đổi scene, 40 click, mute, slider, pause, late decode, hidden/pagehide, touchend unlock, voice ducking, SFX đang phát, stands. Module thật; AudioContext/DOM/network giả lập. |
| test-settings-layout.mjs | 64/64. Main 32 gồm PC override + Mobile, develop 13, feature/mobile 19. Chạy handler trích từ game, kiểm banner timing, sizing không lặp và zoom guard. |
| test-product-routes.mjs | 12/12 đường dẫn module qua /pc và /mobile trên server Product cục bộ, no-store |
| test-online-rescue.mjs — patch kết hợp | 30/30 develop, 30/30 feature/mobile |
| test-v4102-j.mjs — patch kết hợp develop | 648 ca đường cầu J đạt, buffer/K giữ nguyên |
| test-v411-online-visual.mjs — patch kết hợp develop | 12 mode mirror sân, 10 freeze cinematic theo hero/side, resume và cut validation đạt |
| Node syntax, git apply --check | Đạt các file thay đổi và patch đúng base |

Ba OGG nguồn thật đã kiểm giải mã bằng FFmpeg. Không thay codec/assets. Chưa chạy Web Audio thực tế trên iOS/Edge do môi trường không có trình duyệt thực thi tương ứng. Cần xác nhận iOS decodeAudioData với OGG, gesture unlock, đầu trận và kéo slider bằng ngón tay. Test mô phỏng chưa chứng minh thiết bị thật đã đạt.

## 4. Branch, version và conflict

Repo shintuken/Badminton_game, base SHA đọc mới trong turn:
- main 2f843841f983ec230ded43e0d02b411219fc19c8 (Production dual route; PC override dist/pc/game.mjs và Mobile dist/game.mjs).
- develop c0bc370b477e16810579e2792357382e8ff83c80.
- feature/mobile 8b644b231bedad7c5f34b15c5f78fbc6e571457a.

Chọn một patch đúng nhánh và trạng thái code:
- main/audio-viewport.patch: chỉ lỗi mới, cả PC và Mobile main.
- develop/audio-viewport.patch, mobile/audio-viewport.patch: lỗi mới.
- develop/combined-diving-audio-viewport.patch và mobile/combined-diving-audio-viewport.patch: cả Diving Online đã duyệt trước và fix mới, từ base nguyên bản.
- develop/audio-viewport-after-diving.patch và mobile/audio-viewport-after-diving.patch: nếu đã áp patch Diving trước, dùng bản này tránh conflict.
- Main có gd-config/engine khác develop một số phần, không áp patch Diving dành cho develop vào main.

Agent PM giữ lock dist/game.mjs và dist/pc/game.mjs khi tích hợp; Update Sound giữ music/sfx/voice/stands/audio-mixer; Fix Bug giữ viewport/mobile-controls/css. Agent Visual/Logic không ghi file trùng đồng thời. File quản trị repo chưa cập nhật vì chỉ sửa cục bộ.

## 5. Cách nghiệm thu trước release

1. Checkout đúng branch và base SHA, chạy git apply --check <patch> trước khi áp. Commit kèm changelog, test và Sync Report khi tích hợp.
2. Chạy node <folder>/tests/test-audio.mjs . và node <folder>/tests/test-settings-layout.mjs .; main chạy thêm node <folder>/tests/test-product-routes.mjs .; combined chạy node <folder>/tests/test-online-rescue.mjs .
3. Staging iPhone Edge + Safari, Android Chrome, PC Edge/Chrome: menu >40s → đánh bot >60s → clutch → về menu, nhạc chỉ một bài; tắt/mở và kéo BGM 0/10/50/100%, SFX/khán giả, reload giữ prefs; voice duck đúng. Thử 2 tab, đổi app, quay lại, phân biệt hai trình duyệt cùng foreground.
4. Quay 30fps từ loading VS đến 5s sau START, không còn 56px shift/lề đen, portrait/landscape và cache lạnh/ấm. Giữ input double-tap/pinch trên sân, range/scroll trong modal. Nếu còn lỗi, lấy visualViewport width/height/offsetLeft và innerWidth/height, rect #app/#world/#roundBanner, resize count theo frame trên máy thật. Không deploy Production trước khi pass QA.
