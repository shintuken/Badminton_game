# Sync Report — Agent 04 Update Sound

- Task: `V3-DRY-04`; thực thi **Agent độc lập thật** `Agent-04` do Agent 00 PM phân công.
- Ngày: 21/12/2026 (Asia/Ho_Chi_Minh). Phạm vi chỉ đọc, review âm thanh hotfix đã xuất hiện trong Staging trước đó. Không thay đổi game, GitHub, Render hoặc Production. Không nhận thêm task UI/Logic.
- Baseline được PM cung cấp: develop `f694167254690dbf826916d3123c4b4a48750e38`, feature/mobile `15f4c3347ae006c3b1c70a4831d291cf4849c501`; review trên bản local `hotfix_combined/{develop,mobile}` chính là snapshot tích hợp trước đó. Chưa tự truy vấn HEAD/Render trong task này.
- Kết luận: **PASS bộ test mock, chờ QA thiết bị thật**. Không đánh dấu Released.

## 1. Review code

| Bằng chứng | Kết luận |
|---|---|
| `hotfix_base/mobile/dist/music.mjs` | Bản cũ sử dụng ba HTMLAudio loop; chỉ pause khi `!a.volume`. Nếu setter volume không làm đổi readback (mock=1), menu/fight có thể đồng thời chạy và mute không dừng. |
| `hotfix_combined/{develop,mobile}/dist/music.mjs` | BGM dùng một Web Audio BufferSource lặp tại một thời điểm *trong mỗi trang*, dừng nguồn cũ trước khi đổi scene. Cache async, bỏ kết quả không phù hợp desired scene, music=0 dừng, pause trận gain ×.25, voice ducking giữ nguyên. visibilitychange/pagehide dừng, pageshow/gesture hỗ trợ resume. |
| `dist/audio-mixer.mjs` | WeakMap mixer theo AudioContext: gain effects = volume; gain stands = volume × stands khi crowd bật. Khi hidden = true, volume 0. Gain BGM riêng không bị master effects ghi đè. |
| `dist/sfx.mjs`, `dist/voice.mjs`, `dist/stands.mjs` | Effect/voice đi bus effects; cheer đi bus stands và điều chỉnh trực tiếp nguồn còn phát. |
| `dist/game.mjs` các hàm `setMusicLevel`, `musicLabel`, `getAudioContext`, `syncAudioLevels` và handler ở modal Cài đặt | `#bgm` clamp 0..1, ghi nhớ lastMusic >0; #volume/#stands thay đổi ngay mixer, volume=0 dừng voice/crowd/speech preview; không tăng master gain BGM ngoài slider BGM. `musicStarted` chỉ ghi nhận gesture/intent, không xác nhận decode/resume thành công. |

`cmp` xác minh `music.mjs` và `audio-mixer.mjs` PC/mobile byte-identical. FFprobe đối chiếu ba file local `sound-audit/audio/bgm`: đều Vorbis 48 kHz stereo; thời lượng menu 36.922667s, fight 28.235292s, clutch 26.482750s. Không có thay đổi codec/asset trong bản review này; không suy diễn Safari tương thích từ FFprobe.

## 2. Kiểm thử do Agent 04 chạy độc lập

Lệnh (tại thư mục workspace):

```sh
for b in develop mobile; do
  node [artifact riêng]/SL_Mobile_Hotfix/tests/test-audio.mjs hotfix_combined/$b hotfix_base/$b
  for f in music audio-mixer sfx voice stands; do node --check hotfix_combined/$b/dist/$f.mjs; done
done
```

| Nhánh | BEFORE | AFTER | Syntax |
|---|---|---|---|
| develop | Tái hiện lỗi trong mô phỏng iOS volume readback=1 | PASS 36/36 | PASS 5/5 |
| feature/mobile | Tái hiện lỗi trong mô phỏng iOS volume readback=1 | PASS 36/36 | PASS 5/5 |

- Tổng: **72/72 Audio mock**. Đã kiểm module thật với AudioContext, DOM, fetch, decode giả lập: unlock gesture/retry, 40 gesture liên tiếp, đổi scene, mute, gain, late decode (menu/fight/clutch), hidden/pagehide/pageshow, ducking, SFX đang phát, voice, cheer. BEFORE tái hiện overlap và mute không dừng. Không kiểm âm sắc thật, độ trễ đầu vào, tiếng thực phát hoặc browser native.
- Điều kiện thực tế Safari iPhone: **NOT RUN**. Chrome/Edge nghe âm thanh: **NOT RUN**. Test hai trình duyệt foreground: **NOT RUN**; thiết kế không có cơ chế cross-tab/browser lock. Không cộng 72 lần chạy này như 72 testcase mới khác bộ regression cũ.

## 3. Trao đổi thực tế với Agent khác trong phiên

| Gửi/nhận | Nội dung và kết quả |
|---|---|
| Agent 04 → 01 Fix Bug | Gửi contract slider BGM (clamp, lastMusic, savePrefs), master effects/voice/crowd, BGM độc lập. Hỏi UI/touch guard có nuốt `oninput` hay không. |
| Agent 01 → 04 | Phản hồi 13/13 PC, 19/19 mobile mock settings: toggle 0 rồi bật lại .17, kéo 0 vẫn nhớ lastMusic; volume 0 silence/stopVoice/speech cancel; stands sync; guard chỉ game, không preventDefault modal. Chưa kiểm native Safari; không phát hiện conflict handler. Yêu cầu kiểm codec, retry, visibility và hai browser. |
| Agent 04 → 01 | Phản hồi 36/36 mỗi nhánh, musicStarted là intent; codec Vorbis local, retry decode mỗi 3s, không fallback; mock lifecycle đạt, hai browser foreground chưa được khóa lẫn nhau. |
| Agent 05 Documentation → 04 | Yêu cầu kết quả độc lập, lifecycle/volume contract, phạm vi NOT RUN. |
| Agent 04 → 05 | Chuyển số test theo nhánh, module và bus contract, hạn chế iPhone và asset probe; xác nhận không đánh dấu PASS thiết bị. |

## 4. Rủi ro / handoff

1. P1 QA device: trên iPhone Safari (ghi iPhone model/iOS/browser version, chỉ 1 tab foreground), mở Mobile Staging, chạm unlock; chuyển menu → fight → clutch → menu, BGM 0/30/100%, mute/unmute giữ mức cũ, SFX 0/30/100%, crowd, voice, background → foreground. Quay clip và báo PASS/FAIL từng bước. Đối chiếu PC Edge. Chưa gọi đây là xác nhận lỗi đã hết trên thiết bị.
2. Nếu không nghe BGM sau gesture: kiểm tải `.ogg`, AudioContext state/decoder; patch không có format fallback, retry tải/giải mã lỗi mỗi 3s. Có khả năng nhãn nút Tắt nhạc dù decode/resume thất bại; ghi riêng trạng thái âm thanh và nhãn. Không tự lên patch/sửa khi chưa tái hiện.
3. Hai browser hoạt động foreground đồng thời vẫn độc lập; không hứa single-audio toàn hệ điều hành. Tab hidden/pagehide chỉ đã test mock.
4. Agent 01 chịu trách nhiệm native slider/viewport; Agent 04 chịu trách nhiệm âm thanh có nghe đúng và mức thực. Agent 05 ghi nguồn và trạng thái thiết bị còn pending; PM giữ final gate Staging/Production, không release trước khi Product Owner duyệt.

**Trạng thái bàn giao:** `Review – PASS mock, Device QA pending`. Không có quyền ghi nguồn hoặc deploy; không có lock code. Không tự sửa master management files. PM tích hợp báo cáo này vào V3 sau khi review.
