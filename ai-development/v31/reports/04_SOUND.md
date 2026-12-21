# Agent 04 — Update Sound | Kiểm toán Framework V3.1
Task: FW31-SOUND
Target: DOCS_ONLY
Test: PASS — phân tích tĩnh ứng viên V3.1, TOML/YAML Agent 04 parse hợp lệ, node --check 3 script tại thời điểm review; không chạy audio/browser/Render.
Handoff: PM và Agent 05 đối chiếu diff cuối, giữ nguyên cả 3 game refs và ghi rõ phạm vi kiểm thử trong báo cáo tổng.

- Ngày: 22/12/2026 (GMT+7).
- Runtime session: /root/sound_review (Agent độc lập, ChatGPT; không giả lập Codex/Antigravity).
- Scope: READ_ONLY đối với game; chỉ viết file báo cáo này trong staging thư mục Framework.
- Trạng thái: REVIEW; không cấp quyền deploy, không sửa source game.

## 1. Bằng chứng và kết quả

Đã trực tiếp đọc các file ứng viên local `v31/AGENTS.md`, `.codex/agents/sl_update_sound.toml`, `.agents/agents/sl_update_sound.md`, `ai-development/v31/scripts/{install-bootstrap,sync,validate-commit}.mjs`; đối chiếu role V3 `ai-development/agents/04_UPDATE_SOUND.md` và `docs/AUDIO_DESIGN.md` từ bản V3 sẵn trong workspace. Tại lần quan sát, không có đường dẫn `dist/`, asset audio, Render YAML hay package.json trong thư mục ứng viên. TOML parse bằng Python tomllib, frontmatter bằng PyYAML; cú pháp ba script Node hợp lệ. Đây là kiểm tra cấu hình tĩnh, không chứng minh client đích đã nạp agent, cũng không chứng minh gameplay audio trên runtime live.

- Cấu hình hai client giữ đúng vai trò Sound: BGM/SFX, mixer, loop/trigger, audio unlock, volume 0, reset, pause/resume, rematch; làm việc với Agent Fix Bug/Logic/Visual tại hợp đồng event/settings thay vì tự sửa logic/UI.
- Bootstrap installer chỉ fetch docs ref và sao chép file config/script theo allowlist vào local checkout, mặc định dry-run, kiểm tra nhánh đúng target và dirty working tree. Không có hành vi commit/push/deploy ở installer. Tuy nhiên nếu người dùng sau đó tự commit/push config vào nhánh game, Auto-Deploy vẫn có thể chạy.
- Sync script giới hạn remote push bằng ref tường minh `refs/heads/docs/ai-framework-v3`, dùng isolated checkout, không sửa ref game; không sử dụng Render API. Markdown validator chỉ đọc index/commit, không phải chính sách server hay cổng cấp quyền push.
- Baseline audio gần nhất trong tài liệu V3 là AV-DIVE, nhạc một AudioBufferSource loop trong mỗi trang; mock test trước đây không thay thế chạy Safari/Edge. V3.1 không sửa các cơ chế đó.

## 2. Đánh giá bốn phiên bản

Mapping/SHA bên dưới do PM xác minh GitHub và chia sẻ trong lượt này, không phải xác minh runtime độc lập do Agent 04. Candidate game SHA: giữ nguyên baseline; V3.1 là candidate Framework riêng.

| Target | Branch/HEAD | Source/route | Impact | Audio QA live |
|---|---|---|---|---|
| PROD-PC | main / 2f843841f983ec230ded43e0d02b411219fc19c8 | dist/pc/game.mjs; /pc/ | Không thay đổi source/asset theo phạm vi ứng viên | NOT RUN |
| PROD-MOBILE | main / 2f843841f983ec230ded43e0d02b411219fc19c8 | dist/game.mjs; /mobile/ | Không thay đổi source/asset theo phạm vi ứng viên | NOT RUN |
| STG-PC | develop / f694167254690dbf826916d3123c4b4a48750e38 | dist/game.mjs; / | Không thay đổi source/asset theo phạm vi ứng viên | NOT RUN |
| STG-MOBILE | feature/mobile / 15f4c3347ae006c3b1c70a4831d291cf4849c501 | dist/game.mjs; / | Không thay đổi source/asset theo phạm vi ứng viên | NOT RUN |

## 3. Rủi ro và điều kiện chốt

Theo PM đã kiểm tra, ba service game đều bật Render Auto-Deploy. Main PC và Main Mobile dùng chung main; push một thay đổi dù chỉ là Markdown/config có khả năng kích hoạt chung Production. Không push ba refs game, không merge Framework vào chúng, không thay đổi Render. Chỉ docs ref không gắn Render mới thuộc phạm vi đồng bộ. PM cần verify lại 3 head SHA sau commit Framework; nếu có bất kỳ thay đổi ngoài luồng phải báo Thanh. Không được tự kết luận khả năng âm chồng/hành vi Safari đã được xác minh lại chỉ vì Framework PASS.

Nếu cài local bootstrap, review untracked files, tránh đưa chúng vào commit game ngoài phê duyệt. Nếu client chưa nạp agent, dùng handoff thủ công và ghi NOT RUN/BLOCKED. Khi cần release game thật sau này: QA nghe BGM menu/trận/rematch/đổi tab, mixer music/master/stands, mute=0, Safari iPhone và Edge; thực hiện riêng theo đúng candidate SHA và phê duyệt. Rollback report: nếu nội dung cần chỉnh, PM/05 cập nhật một commit docs kế tiếp; không revert game.

## 4. Giao tiếp

ACK scope và kết quả kiểm toán được gửi cho PM; Agent 05 nhận cảnh báo phân biệt kiểm tra tĩnh với thử runtime và yêu cầu không push nhánh game. Không thực hiện bất kỳ ghi bên ngoài workspace nào.
