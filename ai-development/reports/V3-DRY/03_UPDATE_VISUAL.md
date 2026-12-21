# Sync Report — Agent 03 Update Visual (V3-DRY-03)
- Ngày: 21/12/2026, Asia/Ho_Chi_Minh.
- Phiên độc lập: `Agent-03`. PM giao audit read-only; không giữ lock ghi code, không sửa game, không commit hoặc deploy.
- Dữ liệu: bản local `hotfix_combined/develop`, `hotfix_combined/mobile`; so sánh `hotfix_base/{develop,mobile}`; fixture module phụ thuộc `qa_regression`. Các SHA Staging theo báo cáo PM trước: develop `f694167254690dbf826916d3123c4b4a48750e38`; feature/mobile `15f4c3347ae006c3b1c70a4831d291cf4849c501`. Không truy cập lại Render trong lượt audit này.
- Trạng thái: **Review** (kiểm thử local PASS; thiết bị thật và asset thực tế NOT RUN).

## 1. Kết quả rà soát phạm vi
| Hạng mục | Bằng chứng | Kết luận |
|---|---|---|
| ROUND/START | `dist/game.mjs:528-538` mobile, `FLOW_BALANCE` trong gd-config | Bỏ scale 1.35/0.94, chỉ opacity; timing giữ 1.5s/0.8s, animation pause đồng bộ theo flow. Không thay đổi camera design hoặc gameplay. |
| Resize / safe area | `game.mjs:951-959` mobile; `style.css:206`; `mobile-controls.mjs` mountMatchZoomGuard | Đo #world, bỏ resize trùng, renderer.setSize(w,h,false), giữ aspect/FOV; overflow hidden; không đổi thẻ viewport trong trận; zoom guard chỉ vùng gameplay. Cần xác minh Safari iPhone/Edge thật. |
| Initial loading | `initial-loading.mjs` tasks chỉ CSS, ảnh, module game, font; SHA-256 trùng cả bốn bản base/candidate: `565d9cb1af3d9915a774a79d58789a277f2376e3a199e9300bf515d33c1a8a0d` | Initial load chưa chờ model. `scheduleWarm()` game.mjs:1063 sau sl-initial-ready; warm theo picks, có thể tắt nếu mạng chậm/saveData. |
| Loading VS / model | `game.mjs:1493-1546`: glbReady vào pending nhưng `void Promise.allSettled(pending)`, chờ timer 2s/skip; heroModel:154-203 dựng basic rig và bên GLB load companion rồi catch/null | Không bảo đảm GLB + animation sẵn sàng trước trận; fallback rig sẵn có, model có thể hiện giản lược hoặc đổi sang GLB giữa trận. Chưa sửa. |
| Diving online pose | game.mjs:337 relay; 641 notice/shock; 738-753 chọn clip bằng diveClipProgress, directionalDive và groundDive; 141-152 companion retarget chung | Có đường dẫn render từ state authoritative sang 5 clip hướng dive và grounding nếu load thành công. Fallback procedural/basic; không có bằng chứng file binary từng hero nên không xác nhận đủ clip/mesh. |
| Lunge và VFX | `qa_regression/dist/dive-review.mjs` chỉ chọn dive khi p.diving hoặc dash/eligible/charge; `game.mjs:641` notice/shock cho dive/lunge | Lunge không có clip riêng được chọn bởi diveClipProgress; hiện notice/shock, pose đánh/phòng thủ thông thường. Không sửa cơ chế hoặc timing. Các nâng cấp celebration, trail, crater, ultimate vẫn task riêng. |

## 2. Kiểm thử độc lập
Chạy trên bản sao tạm của fixture qa_regression với các module của từng candidate ghi đè (source game nguyên trạng, bản sao đã dọn sau chạy).
| Test | PC develop | Mobile | Giới hạn |
|---|---|---|---|
| test-v411-online-visual.mjs | PASS | PASS | 12 mirrored venue/width visibility, 10 champion/side freezes, resume, validation; software fixture, không phải WebGL thiết bị thật. |
| test-resource-loading.mjs subset | PASS | PASS | Tiến độ, failure, promotion/cache, single transfer, cancel/restart, slow network, markup. Loại đúng dòng kiểm existsSync của asset vì local không có binary; dòng console gốc có chữ 'assets' nhưng mục binary thực tế NOT RUN. |
| Fixture directionalDive + diveClipProgress mới trong thư mục tạm | PASS 19/19 | PASS 19/19 | 16 map tên clip/yaw (8 direction × 2 side), 2 progress, 1 lunge trả null. Không test xương hoặc clipping thực tế. |
| Safari iPhone, Edge, model binary/retarget/grounding, latency online 2 máy | NOT RUN | NOT RUN | Không có thiết bị và binary trong nguồn cục bộ; không kết luận hết giật/animation mượt. |

## 3. Trao đổi Agent — kết quả thật
- **Gửi Agent-01:** đề xuất contract giữ ROUND 1.5s/START 0.8s, chỉ fade, không đổi camera/gameplay; hỏi conflict/side effect. **Phản hồi:** xác nhận 13/13 PC + 19/19 Mobile settings/layout mock; không rewrite viewport, resize #world; risk iOS URL bar và orientation, slider pan-y; bàn giao model fallback/ready timeout cho Visual. Phân định Fix Bug giữ root cause viewport/settings; Visual chịu nghiệm thu layout/model.
- **Gửi Agent-02:** xin contract event/state rescue, không đổi timing/root motion. **Phản hồi:** test rescue 30/30 PC + 30/30 Mobile; host phát `dive|lunge` cùng payload `{dir:[dx,dz]}`, snapshot chuyển p.diving,p.lunging,p.recovery,p.diveDir,p.rescueSlide, guest chặn predicted movement khi rescue và nội suy theo host. Dive clear charge=0, dive .74s/lunge .32s. **Phản hồi Visual cho Logic:** lunge không dedicated clip; binary/grounding chưa xác minh, rủi ro network latency và fallback. **Logic đồng ý:** giữ nguyên defaults/state/event, đưa rủi ro vào handoff, không yêu cầu sửa code.
- **Nhận Agent-05:** yêu cầu xác nhận phạm vi model loading/animation/VFX. **Đã gửi:** loading không await GLB, fallback, companion directional dive và Lunge thiếu dedicated clip; device QA NOT RUN; giữ các task riêng. Agent 05 sẽ tự đối chiếu tài liệu.

## 4. Handoff & tiêu chí cho lần sửa kế tiếp (đề xuất, chưa duyệt)
- Model loading: ưu tiên wait-ready đúng hai hero được chọn + shared animation/court asset, không tải bắt buộc cả 5 hero lúc boot (tăng thời gian và bộ nhớ). Cần PM/Logic xác nhận online ready handshake trước khi thay timer/skip. Thiết kế loading progress từ tài nguyên thật, timeout/retry/fallback rõ ràng, xử lý fail để người dùng không nghĩ game lỗi. Test cache lạnh/ấm, 4G chậm, model 404, đổi hero, retry, online host/guest.
- Diving/Lunge: asset directional clip đúng hướng 2 side, foot/ground contact không xuyên nền, tay cầm vợt không xuyên đầu, giai đoạn tiếp đất–hồi đứng rõ. Lunge clip riêng chỉ là đề xuất; không đổi phạm vi reach, charge, recovery hay collision nếu chưa duyệt. Logic chủ contract gameplay, Visual chủ mapping clip/rig, Sound chủ event timing audio.
- VFX/animation celebration: tách backlog visual; lấy clip gameplay cho từng hero theo event chính xác trước khi brief/gen asset; kiểm tra không che sân/bóng/HUD và không tạo mất công bằng.
- Nghiệm thu viewport: quay 30fps cache lạnh/ấm, từ VS đến sau START trên Safari/Edge iPhone và PC Edge; kiểm tra portrait/landscape, settings slider, pinch/doubletap; nếu còn shift ghi trace visualViewport/innerWidth/height/rect #world, #app, #roundBanner và resize count.
- PM giữ quyền tích hợp `game.mjs` (file chung Audio, Logic, Visual, Fix). Các agent chỉ sửa khi có task+lock đúng phạm vi trên baseline; thay đổi đụng file chung chia theo hunks/tuần tự, kiểm tra regression sau tích hợp. Lần này không có mutation repo.
