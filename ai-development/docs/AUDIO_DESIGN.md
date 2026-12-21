# Thiết kế âm thanh

## AV-DIVE · 21/12/2026 — Cập nhật theo V3

Nguồn: [PC Staging `f694167`](https://github.com/shintuken/Badminton_game/blob/f694167254690dbf826916d3123c4b4a48750e38/HOTFIX-AUDIO-VIEWPORT-CHANGELOG.md) · [Mobile Staging `15f4c33`](https://github.com/shintuken/Badminton_game/blob/15f4c3347ae006c3b1c70a4831d291cf4849c501/HOTFIX-AUDIO-VIEWPORT-CHANGELOG.md) · [Agent 04](../reports/V3-DRY/04_UPDATE_SOUND.md) · [Agent 01](../reports/V3-DRY/01_FIX_BUG.md). SHA theo xác minh PM ở lượt triển khai trước; lượt V3-DRY không truy vấn lại GitHub/Render hoặc test thiết bị.

### BGM và mixer

- Bản cũ dùng HTMLAudio.volume để quyết định pause track đang fade. Trên mô phỏng iOS readback volume=1, nhạc menu và fight phát chồng, mute không dừng. Hai clip người dùng cũng có nhạc chồng; mock xác nhận đường lỗi, không tự coi đó là nguyên nhân duy nhất trên máy thật.
- AV-DIVE dùng một AudioBufferSource loop duy nhất trên mỗi trang. Dừng nguồn cũ ngay khi chuyển scene hoặc music=0; BGM GainNode độc lập, giữ quiet/paused attenuation và voice ducking. Async fetch/decode chống track đến trễ; khi fetch/decode lỗi thử lại sau 3 giây. Khi tab ẩn/pagehide dừng BGM và ngắt/giảm các bus liên quan; khi trở lại cần gesture/resume phù hợp. Không có khóa xuyên hai browser foreground.
- Audio mixer dùng effects bus gain=master, stands bus gain=master × stands × crowd; voice và SFX đi qua hệ thống gain chung. Slider thay đổi mức phát trực tiếp, clamp 0..1; mute master hủy voice/crowd/speech. BGM là slider riêng. Toggle lưu mức lastMusic dương gần nhất, dùng chung handler với slider BGM. musicStarted chỉ thể hiện ý định/gesture; không khẳng định decoder hoặc playback thành công.
- Audio assets và SFX routing theo hit types không đổi. Agent04 ffprobe ba OGG local: Vorbis 48kHz stereo. Chưa test WebAudio decode OGG trên Safari, patch chưa có fallback codec.
- Rescue thành công vẫn dùng event hit/SFX hiện có; dive/lunge không tự thêm impact SFX. Agent04 test audio 36/36 mỗi nhánh, gồm tái hiện IOSAudio volume readback=1 ở baseline; DOM/AudioContext/fetch/decode mocked. Native Safari/Edge, audible clipping và trải nghiệm hai trình duyệt NOT RUN.

Nguồn: [dist/music.mjs](https://github.com/shintuken/Badminton_game/blob/f694167254690dbf826916d3123c4b4a48750e38/dist/music.mjs) · [dist/audio-mixer.mjs](https://github.com/shintuken/Badminton_game/blob/15f4c3347ae006c3b1c70a4831d291cf4849c501/dist/audio-mixer.mjs) · [dist/game.mjs · L378-L415](https://github.com/shintuken/Badminton_game/blob/15f4c3347ae006c3b1c70a4831d291cf4849c501/dist/game.mjs#L378-L415) · [test-hotfix-audio.mjs](https://github.com/shintuken/Badminton_game/blob/15f4c3347ae006c3b1c70a4831d291cf4849c501/test-hotfix-audio.mjs).

---

## Lịch sử V2 — DOC-001 / LOG review

Các mục sau giữ nguyên kết quả audit baseline cũ; nếu khác phần AV-DIVE phía trên, dùng đúng SHA khi đối chiếu, không coi lịch sử là mô tả bản Staging mới.

**DOC-001 · Agent 05 · 21/12/2026**  
[develop · c0bc370b47](https://github.com/shintuken/Badminton_game/tree/c0bc370b477e16810579e2792357382e8ff83c80/) · Đọc mã tĩnh. Chưa chạy game hoặc kiểm thử thiết bị.

## Luồng âm thanh

game.mjs đưa sự kiện đánh cầu vào playHitSfx. Cài đặt volume khởi tạo 0,45 trước khi đọc dữ liệu người chơi. SFX_SHEET khai báo mode, active, volume, rate và file. shuttleSfxPrefs lưu tùy chỉnh. Âm lượng phát theo master × volume của mục × gainScale.

| Sự kiện | Khóa âm thanh | Xử lý |
|---|---|---|
| drop / net | drop / net | Chọn theo loại cú trước khi xét đòn mạnh |
| clear thường | hit_light | rateScale 1,16, gainScale 0,82 + 0,10 × lực |
| drive thường | hit_drive | gainScale 1,03 |
| smash, ultimate hoặc counter | hit_heavy / hit_perfect_smash | Perfect dùng gainScale 1,12 |
| Ghi điểm | shuttle_floor, score_streak | Âm chạm sàn và chuỗi điểm được xử lý riêng |
| Kết thúc | set_win, victory, defeat | Chọn theo kết quả và phía người chơi |

Voice có nhóm chọn tướng, bắt đầu, smash, ultimate, ghi điểm, thắng và thua. Kiểm tra ưu tiên và cooldown trong voice-sheet và voice. stands quản lý tiếng reo, soundtrack được nhập từ music.mjs. Chưa nghe thử, đo clipping hoặc xác nhận nhạc trên thiết bị.

## Tệp tham chiếu cho bản cập nhật âm thanh

- `audio/hit/sfx_badminton_racket_smash_04_tight.wav`
- `audio/hit/sfx_badminton_racket_smash_07_deep_dry.wav`
- `audio/hit/sfx_badminton_racket_smash_11_deep_string.wav`
- `audio/hit-v3/sfx_drive_01.wav`
- `audio/hit-v3/sfx_drive_02.wav`
- `audio/hit-v3/sfx_drive_03.wav`
- `audio/hit-v3/sfx_smash_01.wav`
- `audio/hit-v3/sfx_smash_02.wav`
- `audio/hit-v3/sfx_smash_03.wav`
- `audio/hit-v3/sfx_perfect_smash_01.wav`
- `audio/hit-v3/sfx_perfect_smash_02.wav`
- `audio/hit-v3/sfx_perfect_smash_03.wav`

## Đối chiếu tại commit

[dist/sfx.mjs](https://github.com/shintuken/Badminton_game/blob/c0bc370b477e16810579e2792357382e8ff83c80/dist/sfx.mjs) · [dist/sfx-sheet.mjs](https://github.com/shintuken/Badminton_game/blob/c0bc370b477e16810579e2792357382e8ff83c80/dist/sfx-sheet.mjs) · [dist/voice.mjs](https://github.com/shintuken/Badminton_game/blob/c0bc370b477e16810579e2792357382e8ff83c80/dist/voice.mjs) · [dist/voice-sheet.mjs](https://github.com/shintuken/Badminton_game/blob/c0bc370b477e16810579e2792357382e8ff83c80/dist/voice-sheet.mjs) · [dist/stands.mjs](https://github.com/shintuken/Badminton_game/blob/c0bc370b477e16810579e2792357382e8ff83c80/dist/stands.mjs) · [dist/game.mjs · L429](https://github.com/shintuken/Badminton_game/blob/c0bc370b477e16810579e2792357382e8ff83c80/dist/game.mjs#L429) · [dist/game.mjs · L537-538](https://github.com/shintuken/Badminton_game/blob/c0bc370b477e16810579e2792357382e8ff83c80/dist/game.mjs#L537-L538) · [dist/game.mjs · L624](https://github.com/shintuken/Badminton_game/blob/c0bc370b477e16810579e2792357382e8ff83c80/dist/game.mjs#L624)

## Kiểm tra tiếp theo

Nghe thử cùng tình huống khi bật, tắt tiếng và chơi lại. Xem [bộ ca kiểm thử](QA_CHECKLIST.md) và [sai lệch](../handoff/KNOWN_ISSUES.md).

## Bổ sung LOG-002

Rescue thành công gọi clear Good rồi event hit, dùng tuyến SFX hiện tại, ngoại lệ counter. dive/lunge riêng chỉ notice/shock, không SFX chuyên biệt. Tránh double impact; xem [Sound](../reports/AGENT_04_REPORT.md).
