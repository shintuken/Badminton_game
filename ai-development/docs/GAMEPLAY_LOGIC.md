# Cơ chế thi đấu

## LOG-003 — Giao cầu PA1 (22/12/2026)
- Thanh duyệt PA1: người giao đứng yên và ngắm ngang, người nhận tự do di chuyển **trong ô chéo hợp lệ**, mở khóa cả sân ngay khi phát cầu. Chẵn phải, lẻ trái, giữ/thả tích lực 0,8s, tự giới hạn quỹ đạo hợp lệ. Không sửa Main.
- STG-PC `develop` → `1b21cc4e7ce1f1c628b873db5400f7b6534a5674`; STG-MOBILE `feature/mobile` → `4f4dec53399a5f6f748b3d963b2b46cce47baf64`. Render xác minh cả hai deploy đã live đúng SHA; engine.mjs HTTP 200 và blob SHA khớp bản local. Main vẫn `2f843841f983ec230ded43e0d02b411219fc19c8`.
- QA mỗi target: 2160 cú giao, 48 tình huống di chuyển, 48 bot, 8 chuyển điểm/set; PASS tutorial cũ và mới, tốt nghiệp, cú đánh trả; visual mock PASS 24/24. Chưa xác minh gameplay trực tiếp Edge/iPhone hoặc Online hai máy. Task **STAGING QA**, chưa duyệt Production.
- [PM report](../reports/LOG-003/00_PM.md), báo cáo riêng 01/02/03/05 bên cạnh. Agent 04 không cần sửa âm thanh.


## AV-DIVE · 21/12/2026 — Cập nhật theo V3

Nguồn: [PC Staging `f694167`](https://github.com/shintuken/Badminton_game/blob/f694167254690dbf826916d3123c4b4a48750e38/HOTFIX-AUDIO-VIEWPORT-CHANGELOG.md) · [Mobile Staging `15f4c33`](https://github.com/shintuken/Badminton_game/blob/15f4c3347ae006c3b1c70a4831d291cf4849c501/HOTFIX-AUDIO-VIEWPORT-CHANGELOG.md) · [Agent 02](../reports/V3-DRY/02_UPDATE_LOGIC.md) · [Agent 01](../reports/V3-DRY/01_FIX_BUG.md) · [Agent 03](../reports/V3-DRY/03_UPDATE_VISUAL.md). SHA theo xác minh PM ở lượt triển khai trước; lượt V3-DRY không truy vấn lại GitHub/Render hoặc test thiết bị.

- Thay đổi ở `dist/game.mjs`: trước patch điều kiện chọn `Match` cho session/Online; sau patch `tutor===true?TutorialMatch:RescueMatch`. Host nhận input press/release/dash của guest và tính cùng engine.
- Điều kiện dive vẫn là cầu đang đến trong rally, dash thành công, trong cửa sổ 0,42 s, ngoài reach nhưng trong extra reach 0,95, trần cao 1,60, đúng hướng, đủ stamina (8) và hết recovery. Animation và recovery 0,74 s; lunge thêm 0,38 reach, recovery 0,32 s. Giá trị lấy từ RESCUE_DEFAULTS/LAB_BALANCE, không đổi trong patch.
- Khi cứu thành công, kết quả clear phòng thủ Good, charge=0; không nhận charged smash/Perfect; đường xử lý xóa chargeInput/pending. J/K charge thường và dash hủy charge giữ như trước. Online dùng mặc định GD và charge: không áp cấu hình tùy chỉnh offline tự động.
- Event dive/lunge và state rescue relay đến guest; bỏ dự đoán di chuyển cục bộ lúc diving/lunging nhưng vẫn nội suy tọa độ host, freeze guard giữ nguyên. Cần thử host/guest đổi bên, dash đúng/sai hướng, thấp/cao, tap/hold J/K, thiếu stamina, high RTT và reconnect.
- Agent02 rerun 30/30 ca rescue mỗi nhánh + 5/5 mock renderGuest mỗi nhánh, tổng 70/70. Không phải test WebSocket/thiết bị thật; GLB pose/contact cũng NOT RUN.

Đối chiếu nguồn mới: [dist/game.mjs · L1501-L1502](https://github.com/shintuken/Badminton_game/blob/f694167254690dbf826916d3123c4b4a48750e38/dist/game.mjs#L1501-L1502) · [dist/game.mjs · L1538-L1539](https://github.com/shintuken/Badminton_game/blob/15f4c3347ae006c3b1c70a4831d291cf4849c501/dist/game.mjs#L1538-L1539) · [dist/rescue-engine.mjs](https://github.com/shintuken/Badminton_game/blob/f694167254690dbf826916d3123c4b4a48750e38/dist/rescue-engine.mjs) · [test-hotfix-online-rescue.mjs](https://github.com/shintuken/Badminton_game/blob/15f4c3347ae006c3b1c70a4831d291cf4849c501/test-hotfix-online-rescue.mjs).

---

## Lịch sử V2 — DOC-001 / LOG review

Các mục sau giữ nguyên kết quả audit baseline cũ; nếu khác phần AV-DIVE phía trên, dùng đúng SHA khi đối chiếu, không coi lịch sử là mô tả bản Staging mới.

**DOC-001 · Agent 05 · 21/12/2026**  
[develop · c0bc370b47](https://github.com/shintuken/Badminton_game/tree/c0bc370b477e16810579e2792357382e8ff83c80/) · Đọc mã tĩnh. Chưa chạy game hoặc kiểm thử thiết bị.

## Từ bàn phím đến quỹ đạo

Khi giao cầu, chỉ người có quyền giao được dùng hành động 4 hoặc 5. Trong rally, press nhận cú đầu tiên khi cầu từ đối thủ sang. Hành động đang giữ chặn cú thứ hai. release đánh dấu nhả, tickInput tính lực và gọi action. 0,085 giây là ngưỡng giữ phím trước auto-hit nếu đủ tầm và hết recovery. Miss có thể tạo pending 0,30 giây, cộng bù guest tối đa 0,055 giây; khi hết đệm mà chưa đánh được, engine phát early.

| Đầu vào mặc định | Điều kiện | Kết quả |
|---|---|---|
| J | Lực ≤ 25% và trị tuyệt đối z < 2,2 | net |
| J | Lực ≤ 25% và đứng xa hơn hoặc đúng ranh giới | drop |
| J | Lực > 25% | clear |
| K | Cầu cao ≥ 1,25 và thể lực ≥ 10 | smash |
| K | Thiếu một điều kiện và trị tuyệt đối z < 2,2 | net |
| K | Thiếu điều kiện đập và đứng xa hơn hoặc đúng ranh giới | drive |
| L | Đủ 100 nộ, trừ Kael | Thử đánh ultimate. Vẫn cần hợp lệ về thời điểm và tầm |

J nội suy độ sâu theo các mốc lực 0%, 25%, 60%, 100% tương ứng 0,98 / 1,4 / 3,8 / 6,75. Sau ngưỡng bỏ nhỏ, hướng lên hoặc xuống có thể chỉnh 0,25 đơn vị rồi chặn theo giới hạn. Đây là kết quả hàm jDepth, chưa phải tọa độ rơi đo trên thiết bị.

## Cứu cầu

Với trận offline thông thường, RescueMatch kế thừa Match. Dash thành công mở cửa sổ dive 0,42 giây, tầm cộng thêm 0,95, trần cao 1,60. Lunge cộng 0,38. Phải thực hiện cú đánh với cầu đang đến, có hướng di chuyển phù hợp và thỏa điều kiện thể lực, vị trí, hồi phục. Dash đơn thuần không bảo đảm cứu cầu. resetPoint xóa trạng thái cứu cầu. Online hoặc phiên có session dùng Match theo nhánh chọn lớp, tutorial được xét trước.

## Kết thúc pha cầu

point chỉ nhận khi đang rally. Hủy input cả hai bên, tắt mồi nhử, cộng nộ cho bên thua, phát sự kiện điểm rồi kiểm tra set và trận. Cơ chế J hiện khác quyết định D02 trước đây. Cần kiểm tra lịch sử quyết định trước khi đề xuất đổi lại.

## Đối chiếu tại commit

[dist/engine.mjs · L65-110](https://github.com/shintuken/Badminton_game/blob/c0bc370b477e16810579e2792357382e8ff83c80/dist/engine.mjs#L65-L110) · [dist/engine.mjs · L120-125](https://github.com/shintuken/Badminton_game/blob/c0bc370b477e16810579e2792357382e8ff83c80/dist/engine.mjs#L120-L125) · [dist/engine.mjs · L187-188](https://github.com/shintuken/Badminton_game/blob/c0bc370b477e16810579e2792357382e8ff83c80/dist/engine.mjs#L187-L188) · [dist/rescue-engine.mjs](https://github.com/shintuken/Badminton_game/blob/c0bc370b477e16810579e2792357382e8ff83c80/dist/rescue-engine.mjs) · [dist/game.mjs · L1476](https://github.com/shintuken/Badminton_game/blob/c0bc370b477e16810579e2792357382e8ff83c80/dist/game.mjs#L1476) · [dist/charge-config.mjs](https://github.com/shintuken/Badminton_game/blob/c0bc370b477e16810579e2792357382e8ff83c80/dist/charge-config.mjs)

## Kiểm tra tiếp theo

Tái hiện ở hai phía sân và kiểm tra reset sau khi ghi điểm. Xem [bộ ca kiểm thử](QA_CHECKLIST.md) và [sai lệch](../handoff/KNOWN_ISSUES.md).

## Đính chính và bằng chứng bổ sung LOG-001/002

[Logic](../reports/AGENT_02_REPORT.md) xác minh 648 ca J và 48 tổ hợp engine rescue. Changelog V4.9.2/V4.10.2/V4.10.3 mô tả J gộp có chủ đích sau rollback lịch sử; cần chốt lại D02. Match không có rescue ngoài reach, mặc dù có thể đánh thường khi dash đưa cầu vào tầm. Chưa kiểm thử E2E.
