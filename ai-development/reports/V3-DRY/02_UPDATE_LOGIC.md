# Agent 02 — Update Logic · Sync Report V3-DRY-02

- **Thực thi:** Agent 02 độc lập (phiên Agent-02); PM giao riêng, không thực thi thay agent khác.
- **Ngày:** 21/12/2026 (Asia/Ho_Chi_Minh).
- **Phạm vi:** audit bản hotfix combined sau tích hợp, Diving / Lunge / charge, host/guest. Chỉ đọc source local và chạy test; không sửa gameplay, GitHub, Render hay deploy. Không cấp lock ghi code.
- **Baseline bằng chứng:** thư mục `hotfix_combined/develop` và `hotfix_combined/mobile`, game.mjs blob Git hash lần lượt `9050cadbd9e0b47544424ea969d692e9dd225437` và `bb5def851543832a1bd09512db20199e80368`. Khớp blob commit đã được PM xác minh trong lần deploy (PC `f694167254690dbf826916d3123c4b4a48750e38`, mobile `15f4c3347ae006c3b1c70a4831d291cf4849c501`). Agent này không truy cập lại Render; không khẳng định trạng thái runtime hiện tại.

## 1. Phân tích contract

- `dist/game.mjs`: trước sửa `MatchType=tutor===true?TutorialMatch:mode==='online'||session?Match:RescueMatch`. Sau sửa: `tutor===true?TutorialMatch:RescueMatch`. Online và Offline non-tutorial dùng chung lớp RescueMatch trên cả 2 nhánh; Online vẫn chạy mode duo với host authoritative.
- `dist/rescue-engine.mjs`: không sửa profile/balance trong patch. Gate dive: incoming rally, ngoài reach nhưng còn trong extra reach, đủ hướng/thể lực, trong window sau dash, không đang recovery. Rescue thành công trả defensive clear quality good, charge=0, không nhận charged smash/Perfect; clear chargeInput/pending theo đường tickInput/launch. Mặc định RescueMatch: window 0,42s; extra reach 0,95; max height 1,60; animation/recovery 0,74s; stamina 8; lunge extra reach 0,38; recovery 0,32s. Giá trị lấy từ RESCUE_DEFAULTS kết hợp LAB_BALANCE, không đổi trong patch.
- Host nhận press/release/dash của guest qua queue, gọi cùng engine. Event `dive`, `lunge` bổ sung vào relayedEvents; hostEvent gửi name, player, data {dir:[dx,dz]} và snapshot. captureState giữ player state trừ h/pending, gồm diving, lunging, diveDir, recovery, rescueSlide, stats; guest applyState nhận state và event.
- renderGuest: khi diving hoặc lunging, không dự báo di chuyển riêng; nội suy tọa độ host (authoritative). Mobile giữ touchAllowed và giới hạn snapshot 0,15s; freeze guard không đổi.
- Charge thường: vẫn charge J/K bằng press/hold/release; dash hủy chargeInput như trước. Online `charge:session?undefined:getChargeConfig()`, `useOnlineGdDefaults(true)`; do đó cùng class không đồng nghĩa mọi tùy chỉnh GD/charge Offline đều bằng Online default.

## 2. Kết quả kiểm thử độc lập

| Test | PC develop | feature/mobile | Phạm vi |
|---|---|---|---|
| Node `test-hotfix-online-rescue.mjs` | PASS 30/30 | PASS 30/30 | Engine thật, trích hàm applyGuestActions/captureState; mock host/guest actions; dive giữ/nhả J/K, lunge, âm tính tooFar/tooHigh/wrongDirection/noInput/expired/lowStamina, charge 50% thường, dash hủy charge; relay selection |
| Mock thực thi trích hàm renderGuest | PASS 5/5 | PASS 5/5 | Normal, dive, lunge, freeze, touch disabled; verify không gọi move khi cần guard và vẫn nội suy vị trí authoritative. Không sửa test file repo |
| Hai thiết bị Online thật, latency/reconnect, touch vs keyboard, network packet loss | NOT RUN | NOT RUN | Cần test thực tế sau hotfix |
| GLB pose/contact/recovery ở 5 hướng, lunge, fallback khi asset chậm | NOT RUN | NOT RUN | Phụ thuộc Agent 03; file asset binary không có trong bộ source audit |

**Tổng PASS 70/70 ca local/mô phỏng.** Không gộp đây với kết quả do PM/agent khác chạy trước; không coi mock là kiểm chứng runtime WebSocket/device.

Lệnh tái hiện chính:
```sh
for b in develop mobile; do
  node hotfix_combined/$b/test-hotfix-online-rescue.mjs hotfix_combined/$b
done
```

Test mock bổ sung sử dụng đúng hàm renderGuest trích ra từ game.mjs; context mock gồm latestState, snapshotAt, mobileDevice, touchAllowed, sendGuestInput, match.move counter và phase serve. dt=0,016, thời gian 1000ms, snapshotAt=990ms; ownTarget.x=0,2; assert move count và self.x>0. Đây là test ad hoc tại phiên này, không commit hay coi là test end-to-end.

## 3. Trao đổi thật giữa Agent (sổ nhận-gửi)

| Đối tác | Nội dung gửi | Phản hồi đã nhận / quyết định |
|---|---|---|
| Fix Bug (01) | Contract giữ event và player state, không đổi engine/timing; hỏi viewport/input guard | Agent 01 đã rerun 13/13 PC và 19/19 Mobile mock; không có meta rewrite; touch lock chỉ vùng gameplay, modal không bị cancel; hai bên thống nhất thêm QA touch ROUND/START + recovery/dive, settings online không làm kẹt input. Runtime NOT RUN |
| Visual (03) | Gửi event payload dir, state dive/lunge/recovery/diveDir/rescueSlide, timeline; hỏi clip trên 2 bên | Agent 03 xác nhận diveClipProgress đọc diving hoặc dash + diveEligible + held/pending, không có nhánh lunging riêng; directional clip + groundDive nếu có GLB, lunge nhận notice/shock và procedural defense pose; thiếu companion GLB dùng fallback. Agent 02 đồng ý giữ engine timing/physics, giao VIS kiểm clip lunge và 5 hướng khi có asset |
| Documentation (05) | Gửi bằng chứng source và kết quả 60/60 + 10/10, ngoại lệ Online default và Visual | Agent 05 yêu cầu kết luận tách class parity / network parity / pose / charge; Agent 02 đã gửi lại đầy đủ. Không ghi kết luận thiết bị thật |

## 4. Rủi ro và bàn giao

- Chưa khẳng định trải nghiệm Diving Online giống hệt Offline ở mạng thật: guest chỉ nhận authoritative snapshot/event, có thể thấy pose/slide trễ khi RTT lớn. Cần 2 thiết bị cùng bản Staging; thử Host/Guest đổi bên, J/K tap/hold, dash đúng/sai hướng, thấp/cao, đủ/thiếu stamina, recovery không trượt đôi, kiểm event chỉ báo đúng bên, snapshot khi reconnect và high RTT.
- Không thay đổi chiều dài animation chỉ vì clip đẹp hơn: cấm Visual đổi hit/recovery/collision; cần clip dựa state hiện tại. Lunge là task Visual độc lập, không phát sinh thay đổi logic nếu chưa duyệt.
- Kiểm thử chung Fix Bug: touch trong ROUND/START, mở modal settings, hồi phục sau dive, tránh giữ phím hoặc input bị kẹt.
- Cần người test xác nhận cùng nhánh hoặc phòng tương thích; chưa xác minh cross-version client / PC-mobile cross-service. Không test ghép bản cũ với bản mới rồi coi đó là parity.
- Không chỉnh source, không triển khai. **Trạng thái:** Review — bằng chứng local/mock đạt; PM quyết định bước tiếp, Agent 05 cập nhật tài liệu theo bằng chứng này.
