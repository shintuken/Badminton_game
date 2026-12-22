# LOG-003 · Giao cầu chéo sân PA1

Agent 05 — Documentation · 22/12/2026 · Quyền ghi tài liệu cục bộ

## Quyết định đã duyệt

**Người giao đứng yên. Người nhận được đi lại trong ô nhận chéo sân.** Giới hạn có hiệu lực từ lúc chuẩn bị giao đến khi vợt chạm cầu. Cả hai trở lại điều khiển bình thường ngay khi giao, không chờ cầu qua lưới. Đây là luật arcade riêng của Shuttle Legends.

- Điểm **của bên giao trong set hiện tại** quyết định vị trí. Điểm 0 và chẵn giao bên phải, điểm lẻ giao bên trái, tính theo hướng nhân vật nhìn về lưới. Người thắng pha cầu giao tiếp theo điểm mới của mình. Ví dụ, P2 vừa giành quyền giao ở tỷ số P1 4–3 P2 thì P2 giao từ bên trái.
- Trước khi giao, bàn phím hoặc joystick của người giao đổi hướng ngắm giữa đường giữa và biên ngoài. Không nghiêng ngang thì ngắm giữa ô. Giữ nút đánh hoặc đập để tích lực, thả để giao. Tích đầy sau 0,8 giây. Lực càng lớn, điểm rơi càng sâu. Hệ thống giới hạn điểm rơi hợp lệ ở cả lực tối thiểu và tối đa.
- Người nhận có thể tiến, lùi và dịch ngang trong ô. Trước khi giao, hai bên không được Dash, Diving hoặc Ultimate. Không trừ điểm vì người nhận chạm ranh giới di chuyển.
- Vùng đích tô sáng khi chuẩn bị giao. Điểm ngắm chỉ dành cho người trực tiếp giao trên màn hình riêng. Đấu hai người chung màn hình ẩn điểm ngắm. Khi máy giao trong tập tự do, người nhận không thấy điểm ngắm của máy.
- Tỷ lệ giao ngắn / trung bình / sâu theo thiết kế của Bot lần lượt là Dễ 15/60/25%, Trung bình 30/30/40%, Khó 35/10/55%. Các bài hướng dẫn có vị trí và đường cầu dựng sẵn được giữ riêng để tránh kẹt bài tập.

## Phạm vi và bàn giao

| Target | Nhánh, SHA gốc | Phạm vi |
|---|---|---|
| STG-PC | develop · f694167254690dbf826916d3123c4b4a48750e38 | Kiểm tra bàn phím, local PvP và Online tại / |
| STG-MOBILE | feature/mobile · 15f4c3347ae006c3b1c70a4831d291cf4849c501 | Kiểm tra joystick, giữ/thả và Online tại / |
| PROD-PC | main · 2f843841f983ec230ded43e0d02b411219fc19c8 | Ngoài phạm vi, /pc/ |
| PROD-MOBILE | main · 2f843841f983ec230ded43e0d02b411219fc19c8 | Ngoài phạm vi, /mobile/ |

Agent 02 phụ trách quy tắc trong `dist/engine.mjs`. Agent 03 phụ trách hiển thị và nhập liệu trong `dist/game.mjs`. Agent 05 đã trao đổi trực tiếp với hai Agent, rà luồng tập tự do và cảnh báo điểm đổi người giao trong `dist/tutorial.mjs`. Các mục trên mô tả thiết kế đã duyệt. PM đối chiếu SHA ứng viên và kết quả kiểm thử với báo cáo của Agent 01–03 trước nghiệm thu.

## Kiểm tra trên từng bản Staging

- [ ] Đổi quyền giao giữa P1/P2, kiểm tra chẵn, lẻ và đầu set mới. Hai nhân vật đứng chéo nhau đúng góc nhìn.
- [ ] Người giao giữ phím hướng vẫn đứng yên. Người nhận di chuyển được tới bốn phía của ô, giữ phím không vượt biên. Sau cú giao, người nhận đi qua đường giữa được ngay.
- [ ] Thử chạm nhanh, giữ 0,4 giây và giữ quá 0,8 giây tại cả hai góc. Cầu qua lưới và rơi trong ô nếu không bị đánh trả. Không phát sinh cú đánh thứ hai khi nhả nút.
- [ ] Không Dash, Diving, Ultimate trước khi giao. Sau giao kiểm tra đánh trả, tích lực, Dash, Diving và Ultimate theo luật hiện hành.
- [ ] Hai máy Online đổi vai giao/nhận, đối chiếu điểm rơi và giới hạn di chuyển. Người nhận không thấy điểm ngắm. Local PvP không lộ điểm ngắm.
- [ ] Kiểm tra Bot, tập tự do, bài hướng dẫn di chuyển, bài giao cầu và thử thách cuối. Không kẹt màn hình chờ.

Test: NOT RUN — Agent 05 không chạy gameplay hoặc ký kết quả kiểm thử thiết bị.
Handoff: Agent 01 ghi bằng chứng theo target. PM ghi SHA thực tế và trạng thái Staging sau tích hợp, không phát hành Production trong đợt này.
