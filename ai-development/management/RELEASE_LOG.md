# RELEASE_LOG — Quản lý phiên bản, Staging và Production

## LOG-003 — Giao cầu PA1 (22/12/2026)
- Thanh duyệt PA1: người giao đứng yên và ngắm ngang, người nhận tự do di chuyển **trong ô chéo hợp lệ**, mở khóa cả sân ngay khi phát cầu. Chẵn phải, lẻ trái, giữ/thả tích lực 0,8s, tự giới hạn quỹ đạo hợp lệ. Không sửa Main.
- STG-PC `develop` → `1b21cc4e7ce1f1c628b873db5400f7b6534a5674`; STG-MOBILE `feature/mobile` → `4f4dec53399a5f6f748b3d963b2b46cce47baf64`. Render xác minh cả hai deploy đã live đúng SHA; engine.mjs HTTP 200 và blob SHA khớp bản local. Main vẫn `2f843841f983ec230ded43e0d02b411219fc19c8`.
- QA mỗi target: 2160 cú giao, 48 tình huống di chuyển, 48 bot, 8 chuyển điểm/set; PASS tutorial cũ và mới, tốt nghiệp, cú đánh trả; visual mock PASS 24/24. Chưa xác minh gameplay trực tiếp Edge/iPhone hoặc Online hai máy. Task **STAGING QA**, chưa duyệt Production.
- [PM report](../reports/LOG-003/00_PM.md), báo cáo riêng 01/02/03/05 bên cạnh. Agent 04 không cần sửa âm thanh.


## Release Framework V3.1 (không phải release game)
Chỉ tài liệu/config/tool trên nhánh docs. Không thay đổi release game, không yêu cầu Render deploy. Các nhánh game bật auto-deploy; không push chúng trong đợt rollout. Xem [PM report](../v31/reports/00_PM.md).


## Bốn target bắt buộc — xác minh GitHub và cấu hình service 22/12/2026 (GMT+7)
| Target | Nhánh | Version nhãn | Source game | SHA HEAD | URL |
|---|---|---|---|---|---|
| PROD-PC (Main PC) | main | 4.11.4 | dist/pc/game.mjs | 2f843841f983ec230ded43e0d02b411219fc19c8 | https://shuttle-legends-play.onrender.com/pc/ |
| PROD-MOBILE (Main Mobile) | main | 5.1.3 | dist/game.mjs | 2f843841f983ec230ded43e0d02b411219fc19c8 | https://shuttle-legends-play.onrender.com/mobile/ |
| STG-PC (Staging PC) | develop | 4.11.4 | dist/game.mjs | 1b21cc4e7ce1f1c628b873db5400f7b6534a5674 | https://badminton-game-k17c.onrender.com/ |
| STG-MOBILE (Staging Mobile) | feature/mobile | 5.1.3 | dist/game.mjs | 4f4dec53399a5f6f748b3d963b2b46cce47baf64 | https://badminton-game-mobile-staging.onrender.com/ |

Hai bản Main cùng branch/service/SHA nhưng entry và override khác nhau; PC override game.mjs và arena3d.mjs, các module khác dùng chung dist. Root Production tự detect; dùng route tường minh để QA. Hai Staging là service riêng. SHA trên là HEAD đã kiểm tra, không mặc định đồng nghĩa bản runtime live. Không bump nhãn game vì chỉ đồng bộ docs.

**Quy định bắt buộc:** mỗi task và report ghi TARGET (một hoặc nhiều ID trong bốn target), branch + SHA, source/route, quyền, impacted/unaffected/N/A, QA từng target. Nếu người dùng không rõ target, hỏi Product Owner trước khi sửa code hoặc deploy. Không tự mở rộng qua target khác. Mọi thay đổi shared module hoặc main cần đánh giá ảnh hưởng cả Main PC và Main Mobile; deploy main là deploy chung, không được gọi là deploy riêng PC/Mobile. Production cần approval đúng candidate và scope, không tự merge Staging sang main. Chỉ PM cập nhật master state và phối hợp Agent 05. Nhánh `docs/ai-framework-v3` dùng cho hồ sơ Markdown chung, không phải nhánh game, không gắn Render; không merge vào nhánh game chỉ vì đồng bộ tài liệu.

[Audit mapping](../reports/GITHUB-AUDIT-20261222/02_UPDATE_LOGIC.md)

> Phần lịch sử dưới đây được giữ để đối chiếu; quy định và mapping mới nhất ở trên có ưu tiên.

Phiên bản: V3 • Chủ thể ghi: Agent 00 (PM)

> Đọc cập nhật mới nhất cuối file và PROJECT_STATE.md. Các mục khởi tạo/audit V2 được giữ lịch sử, không phải trạng thái hiện tại.

## 1. Thông tin môi trường tham chiếu

| Hạng mục | Giá trị dự kiến / đã biết | Trạng thái xác minh |
|---|---|---|
| Source repo | shintuken/Badminton_game | Chưa kiểm tra trong phiên V2 |
| Development | develop | Chưa kiểm tra |
| Staging | Render, URL TBD | Chưa kiểm tra |
| Production | main; https://shuttle-legends-play.onrender.com/ | Chưa kiểm tra |
| Version / SHA hiện hành | TBD | Không suy diễn từ lịch sử |

Bộ file này chỉ phục vụ điều phối, không thay đổi repo, source code hoặc deploy. Bất kỳ quyền tích hợp/deploy tương lai phải được xác minh riêng. Cần kiểm tra Render auto-deploy và nhánh theo dõi trước khi merge/push, vì commit có thể kích hoạt triển khai.

## 2. Cổng kiểm soát release

| Gate | Điều kiện |
|---|---|
| G0 — Scope | Product Owner duyệt phạm vi; task ID, version, tiêu chí rõ ràng |
| G1 — Code Review | Agent 05 đối chiếu tài liệu với SHA, ghi sai lệch và kết quả. PM review diff/commit, không conflict; changelog, kỹ thuật, handoff đầy đủ |
| G2 — Integration | Kiểm tra baseline; khóa PM; quyền merge/deploy Staging được xác nhận |
| G3 — Staging QA | Đúng candidate SHA đang chạy; build, regression, PC/Mobile, test liên mảng PASS theo tiêu chí; có bằng chứng |
| G4 — Approval | Product Owner duyệt Production rõ ràng cho đúng candidate SHA và phạm vi; kế hoạch rollback |
| G5 — Production | Xác minh cấu hình, triển khai được phép, xác nhận SHA và smoke test; ghi nhật ký |

Nếu test quan trọng FAIL/NOT RUN hoặc SHA thay đổi, không chuyển qua G4/G5. PM báo blocker; chỉ Product Owner quyết định thay đổi tiêu chí hoặc phạm vi với rủi ro được ghi rõ. Mọi candidate thay đổi sau duyệt cần QA và phê duyệt lại. Không tự động thăng Staging thành Production.

## 3. Mẫu release candidate

```md
### Version / Release ID / Candidate SHA
- Phạm vi và phê duyệt scope:
- Task ID đã bao gồm / hoãn:
- SHA baseline và SHA candidate / diff:
- Thông tin branch / build artifact:
- Changelog, tài liệu kỹ thuật, handoff:
- Phụ thuộc, conflict, tồn đọng:
- Quyền tích hợp / deploy Staging:
- Staging URL / ngày / SHA xác minh:
- Production hiện tại (SHA + URL):
- Backup/checkpoint / kế hoạch rollback đã kiểm tra:
- Trạng thái gate G0–G5:
- Phê duyệt Production (Product Owner, thời gian, SHA, phạm vi, bằng chứng):
- Kết quả Production (thời gian, SHA, smoke test, bằng chứng):
- Quyết định cuối / người chịu trách nhiệm:
```

## 4. Mẫu kiểm thử

Mỗi hàng ghi status PASS / FAIL / NOT RUN / N/A; N/A phải giải thích, NOT RUN không tính là pass. Kiểm thử trên đúng candidate và ghi lệnh/test thực tế, thiết bị, trình duyệt, URL, evidence.

| Case | Kỳ vọng | PC | Mobile | Bằng chứng / lý do |
|---|---|---|---|---|
| Build và tải màn chính | Không lỗi blocking | NOT RUN | NOT RUN | Mẫu |
| Điều khiển, giao cầu và rally | Input phản hồi, không lỗi gameplay | NOT RUN | NOT RUN | Mẫu |
| Điểm, set, kết thúc / chơi lại | Luật đúng, reset đúng | NOT RUN | NOT RUN | Mẫu |
| Các mode bị tác động | Hoạt động theo đặc tả | NOT RUN | NOT RUN | Mẫu |
| Skill, AI, dash / charge nếu liên quan | Đúng cấu hình duyệt | NOT RUN | NOT RUN | Mẫu |
| UI, VFX, animation nếu liên quan | Không che sân, không vỡ layout | NOT RUN | NOT RUN | Mẫu |
| SFX/BGM/voice nếu liên quan | Đúng trigger, âm lượng, không trùng | NOT RUN | NOT RUN | Mẫu |
| Từng acceptance criterion của task | Đạt theo brief | NOT RUN | NOT RUN | Mẫu |
| Smoke test sau deploy | Đúng SHA, môi trường khỏe, mode chính chạy | NOT RUN | NOT RUN | Mẫu |

Các hàng trên là checklist tham chiếu, không phải kết quả kiểm thử.

## 5. Rollback

1. Xác định SHA/bản deploy ổn định trước ứng viên; xác minh quyền và phương thức rollback thực tế trước khi release.
2. Nếu xảy ra lỗi nghiêm trọng, báo Product Owner/phụ trách kỹ thuật; thực hiện rollback theo phương án được phê duyệt, không force push/xóa lịch sử.
3. Kiểm tra bản rollback đúng SHA, chạy smoke test, ghi thời gian và bằng chứng; task bị ảnh hưởng chuyển về trạng thái phù hợp sau xác minh. Không tự tuyên bố lỗi đã được xử lý.
4. Nếu rollback chưa được phê duyệt hoặc không khả thi, ghi blocker và chờ quyết định, không triển khai thử tùy tiện.

## 6. Lịch sử release (append-only)

| Version | Môi trường | SHA | Trạng thái QA | Phê duyệt | Kết quả / thời gian |
|---|---|---|---|---|---|
| — | — | — | Chưa kiểm thử | — | Khởi tạo V2, chưa release |

## 7. Nhật ký quyết định

Chưa có quyết định release. Không có ứng viên Staging/Production nào được tạo trong lần khởi tạo này.


## Cập nhật AV-DIVE — trạng thái xác minh lần trước 21/12/2026
| Môi trường | Branch / SHA | URL | Render deploy ID / trạng thái xác minh trước đó |
|---|---|---|---|
| PC Staging | develop / f694167254690dbf826916d3123c4b4a48750e38 | https://badminton-game-k17c.onrender.com/ | [ID nội bộ] — live |
| Mobile Staging | feature/mobile / 15f4c3347ae006c3b1c70a4831d291cf4849c501 | https://badminton-game-mobile-staging.onrender.com/ | [ID nội bộ] — live |
| Production | main / 2f843841f983ec230ded43e0d02b411219fc19c8 | https://shuttle-legends-play.onrender.com/ | [ID nội bộ] — không cập nhật |

Lượt tích hợp trước xác minh module live byte-for-byte khớp local; không có force-push. Lượt V3 chỉ đọc snapshot local, không recheck live, không deploy. G0–G2 đã thực hiện với AV-DIVE, G3 **chờ QA Safari/Edge và Online thật**; G4/G5 chưa duyệt, Production không được nâng. Candidate đổi phải QA và phê duyệt lại.
