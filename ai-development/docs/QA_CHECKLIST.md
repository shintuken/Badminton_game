# Kiểm thử

## AV-DIVE · 21/12/2026 — Cập nhật theo V3

Nguồn: [PC Staging `f694167`](https://github.com/shintuken/Badminton_game/blob/f694167254690dbf826916d3123c4b4a48750e38/HOTFIX-AUDIO-VIEWPORT-CHANGELOG.md) · [Mobile Staging `15f4c33`](https://github.com/shintuken/Badminton_game/blob/15f4c3347ae006c3b1c70a4831d291cf4849c501/HOTFIX-AUDIO-VIEWPORT-CHANGELOG.md) · [Agent 01](../reports/V3-DRY/01_FIX_BUG.md) · [Agent 02](../reports/V3-DRY/02_UPDATE_LOGIC.md) · [Agent 03](../reports/V3-DRY/03_UPDATE_VISUAL.md) · [Agent 04](../reports/V3-DRY/04_UPDATE_SOUND.md) · [Agent 05](../reports/V3-DRY/05_DOCUMENTATION.md). SHA theo xác minh PM ở lượt triển khai trước; lượt V3-DRY không truy vấn lại GitHub/Render hoặc test thiết bị.

### Kiểm thử local đã thực hiện độc lập

| Test | PC | Mobile | Mức bằng chứng |
|---|---|---|---|
| Audio | PASS 36/36 | PASS 36/36 | Module thật; mock AudioContext/DOM/fetch/decode |
| Settings/layout | PASS 13/13 | PASS 19/19 | Handler, mock DOM/renderer/event |
| Rescue/charge | PASS 30/30 | PASS 30/30 | Engine thật, mock host/guest input và snapshot |
| Tổng 3 bộ hotfix | PASS 79/79 | PASS 85/85 | 164/164; không cộng hai lần lượt trước và rerun |
| Bổ sung renderGuest | PASS 5/5 | PASS 5/5 | Mock trích hàm; Agent02, 10 ca ngoài 164 |
| J-depth/preview/trajectory | PASS 648/648 | NOT RUN trong bằng chứng đang có | Lượt tích hợp PM trước, không phải lượt rerun này |
| Build, home HTTP, module khớp byte | PASS | PASS | PM xác minh lúc deploy trước; không recheck live trong lượt V3 |

Chạy tại repo root của branch đúng SHA:
```sh
node test-hotfix-audio.mjs
node test-hotfix-settings-layout.mjs
node test-hotfix-online-rescue.mjs
```

### Kiểm thử thực tế cần hoàn thành ở Staging (G3 chưa đạt)

Điền device, browser/version, SHA, chế độ, thao tác, expected/actual, PASS/FAIL/NOT RUN (N/A có lý do), clip/log. Không cộng số case mock vào QA thiết bị.

| Case | Kỳ vọng | PC | Mobile |
|---|---|---|---|
| AV01 — vào trận 3 lần, menu→fight→menu, thắng/thua/chơi lại | Không chồng nguồn BGM trong một trang, chuyển track đúng | NOT RUN | NOT RUN |
| AV02 — toggle BGM, kéo 0/30/100% BGM/SFX/stands, voice | Gain đổi thực, mute dừng, khôi phục mức dương, native slider không bị touch guard chặn | NOT RUN | NOT RUN |
| AV03 — background/foreground, gesture, decode OGG | Dừng/resume đúng, lỗi decoder ghi log, không phát lặp do tải muộn | NOT RUN | NOT RUN |
| AV04 — intro ROUND/START, resize, orientation, URL bar | Không giật viewport, modal/touch đúng; ghi frame time và visualViewport nếu fail | NOT RUN | NOT RUN |
| AV05 — offline vs Online cùng version, đổi bên host/guest; J/K tap/hold, dash sai/đúng hướng | Chung lớp rescue, thực thi đúng hướng/cửa sổ/tầm/stamina; clear Good charge=0, charge thường giữ nguyên | NOT RUN | NOT RUN |
| AV06 — Online latency/reconnect, pose dive 5 hướng/lunge, hồi phục | State authoritative, không slide đôi/kẹt input, pose phù hợp; không suy từ lớp engine sang bảo đảm parity mạng | NOT RUN | NOT RUN |
| MODEL01 — mạng chậm/asset fail tại initial load và trận | Model hoặc trạng thái rõ, fallback an toàn; task riêng, chưa patch | NOT RUN | NOT RUN |

Lịch sử Q08 bên dưới nói Match Online tại SHA cũ; dùng AV05/06 cho hotfix. Q15 có baseline mobile mới nhưng chưa test thiết bị. Trường hợp khác ngoài patch giữ nguyên checklist V2 và kiểm theo release scope.

---

## Lịch sử V2 — DOC-001 / LOG review

Các mục sau giữ nguyên kết quả audit baseline cũ; nếu khác phần AV-DIVE phía trên, dùng đúng SHA khi đối chiếu, không coi lịch sử là mô tả bản Staging mới.

**DOC-001 · Agent 05 · 21/12/2026**  
[develop · c0bc370b47](https://github.com/shintuken/Badminton_game/tree/c0bc370b477e16810579e2792357382e8ff83c80/) · Đọc mã tĩnh. Chưa chạy game hoặc kiểm thử thiết bị.

## Lệnh có trong package.json

npm test mặc định nối 11 script bằng && nên sẽ dừng ở lỗi đầu tiên. Các nhóm lab, charge, visual, tutorial và loading có lệnh riêng.

- `npm run test` → `node test.mjs && node test-v33.mjs && node test-v33b.mjs && node test-v34.mjs && node test-v40-online.mjs && node test-v42-dash.mjs && node test-v43-smash.mjs && node test-v44.mjs && node test-v45-movement.mjs && node test-v46-defense.mjs && node test-v47-emotion.mjs`
- `npm run test:lab` → `node test-v49-lab.mjs && node test-v491-lab.mjs`
- `npm run test:charge` → `node test-v492-charge.mjs && node test-v4103-charge.mjs`
- `npm run test:visual` → `node test-v410-visual.mjs && node test-v411-online-visual.mjs && node test-v4102-j.mjs`
- `npm run test:tutorial` → `node test-tutorial.mjs`
- `npm run test:loading` → `node test-resource-loading.mjs`

## Ma trận nghiệm thu

Toàn bộ case dưới đây là NOT RUN. Ghi riêng PC và Mobile, thiết bị, trình duyệt, SHA, kết quả thực tế, ảnh hoặc clip. Chỉ đánh dấu N/A khi có lý do cụ thể.

| ID | Thao tác | Mong đợi theo mã hoặc mục tiêu kiểm thử |
|---|---|---|
| Q01 | Tải mới và thử lại sau lỗi module | Có trạng thái tải và đường thử lại khi lỗi |
| Q02 | Mở hồ sơ sạch và hồ sơ có phím tùy chỉnh | Mặc định J/K/L, bảng hướng dẫn phản ánh bindings |
| Q03 | Đưa tỉ số đến 7–7 rồi ghi điểm, lặp đến hai set thắng | Set kết thúc ở 8, trận dừng khi thắng 2 set |
| Q04 | Thử J 25% và trên 25% ở hai phía ranh z=2,2 | Phân biệt net, drop và clear theo bảng gameplay |
| Q05 | Thử K sát ngưỡng y=1,25 và stamina=10 | Smash khi đủ cả hai tiêu chí, thiếu thì net hoặc drive |
| Q06 | Dash liên tiếp, chờ đủ hồi | Tối đa 1 lượt, hồi 2,5 giây ở cấu hình gốc |
| Q07 | Offline dash cứu cầu có hoặc không nhấn đánh, thử ngoài 0,42 giây | Không tự cứu chỉ nhờ dash. Đối chiếu điều kiện RescueMatch |
| Q08 | Online tạo phòng, vào, sẵn sàng, dash khách, chơi lại | Đối chiếu hai máy, pause bị khóa. Ghi riêng hành vi Match |
| Q09 | Kael đủ nộ thử L, sau đó smash và cho đối thủ trả | Không kích hoạt bằng L, hoàn 40 nộ đúng một lần khi đỡ được |
| Q10 | Kiểm tra ultimate bốn tướng khác | Đo thời gian Lyra, góc Zephyr, tầm Titan, mồi Volt theo bảng skill |
| Q11 | Sửa cấu hình offline, vào rồi rời Online | Online áp mặc định và thoát khôi phục cấu hình offline |
| Q12 | So sánh drive, smash, Perfect, mute và chơi lại | Chọn đúng nhóm SFX, không phát lặp ngoài ý muốn |
| Q13 | Thử từng tướng, mất WebGL và tải model | Ghi nhận renderer thay thế, pose vợt, khung hình và bố cục |
| Q14 | Chơi bài học và training | Chuyển bước đúng, training không tăng điểm set theo nhánh point |
| Q15 | Chạy bản Mobile sau khi xác minh đúng SHA | Kiểm tra touch, vùng an toàn, xoay màn và hiển thị HUD. Chưa có baseline Mobile |

## Đối chiếu tại commit

[package.json](https://github.com/shintuken/Badminton_game/blob/c0bc370b477e16810579e2792357382e8ff83c80/package.json) · [README.md](https://github.com/shintuken/Badminton_game/blob/c0bc370b477e16810579e2792357382e8ff83c80/README.md) · [dist/game.mjs · L1476](https://github.com/shintuken/Badminton_game/blob/c0bc370b477e16810579e2792357382e8ff83c80/dist/game.mjs#L1476) · [dist/engine.mjs · L76-88](https://github.com/shintuken/Badminton_game/blob/c0bc370b477e16810579e2792357382e8ff83c80/dist/engine.mjs#L76-L88) · [dist/gd-config.mjs](https://github.com/shintuken/Badminton_game/blob/c0bc370b477e16810579e2792357382e8ff83c80/dist/gd-config.mjs) · [dist/rescue-engine.mjs](https://github.com/shintuken/Badminton_game/blob/c0bc370b477e16810579e2792357382e8ff83c80/dist/rescue-engine.mjs)

## Kiểm tra tiếp theo

Thử giao cầu, rally, ghi điểm, chuyển set, chơi lại và trường hợp biên của task trên PC và Mobile. Xem [bộ ca kiểm thử](QA_CHECKLIST.md) và [sai lệch](../handoff/KNOWN_ISSUES.md).

## Bằng chứng cục bộ LOG-001/002

PASS 648 hồi quy J/preview và 48 assertion đối chiếu lớp engine; PASS xác nhận sự khác biệt, không phải nghiệm thu parity. Các case browser/thiết bị/Online thật vẫn NOT RUN. Xem [Logic](../reports/AGENT_02_REPORT.md) và [Bug](../reports/AGENT_01_REPORT.md).
