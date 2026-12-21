# Documentation — Audit chuẩn bị xuất bản Framework V3 lên GitHub
Ngày 21/12/2026 · Agent 05 · REVIEW; chỉ đọc, chưa thay đổi original/repo/Render.

## 1. Phạm vi audit và kết luận

Kiểm kê 50 file Markdown trong bộ `[artifact riêng]/SL_V3`; rà soát text và các pattern email, dạng API token/private key phổ biến, assignment credential, ID Render, IP, đường dẫn local/runtime, tên người. Đối chiếu tài liệu mapping với bản local Production và bằng chứng deploy trước đó. Không recheck HEAD, cấu hình hoặc runtime live; không phải chứng nhận không tồn tại bí mật trong repo game hay hệ thống khác.

- Không phát hiện email, mẫu secret token/key, private key hoặc giá trị credential được gán bằng mẫu regex trong bundle. Không có file binary/video. IP `0.0.0.0` và localhost chỉ là hướng dẫn dev.
- Có dữ liệu không cần công khai: 15 lần xuất hiện ID Render service/deploy ở 3 file; 17 đường dẫn runtime/local tuyệt đối ở 6 file; 27 lần path relative của fixture local ở 8 file; tên người quản lý lặp nhiều file. Không có bằng chứng đây là bí mật xác thực, nhưng là thông tin vận hành không cầnเผย lên kho công khai.
- **Không đề xuất đẩy bản gốc nguyên xi.** Tạo bản copy public-safe, bảo toàn báo cáo gốc riêng cho user. QA file list và diff trước xuất bản.

## 2. Phân loại và đề nghị sanitize

| Nhóm | Vị trí | Đề xuất |
|---|---|---|
| ID metadata Render (service/deploy) | docs/DEPLOYMENT.md, management/RELEASE_LOG.md, reports/V3-DRY/05_DOCUMENTATION.md | Bỏ / thay bằng “lưu trong sổ nội bộ”; giữ môi trường/nhánh/SHA và trạng thái xác minh theo lượt trước, không nhóm Production vào Staging. ID không phải token nhưng không cần public. |
| Runtime session và đường dẫn máy cụ thể | management/SESSION_LOG.md; reports/V3-DRY/{01_FIX_BUG,02_UPDATE_LOGIC,03_UPDATE_VISUAL,04_UPDATE_SOUND,05_DOCUMENTATION}.md | Thay đường dẫn tuyệt đối/runtime `Agent-00/…`, `[artifact riêng]/…` bằng Agent ID và run label V3-DRY-01..05, nói rõ “run label/alias bản public, ID runtime gốc lưu riêng”. Không biến alias thành tuyên bố ID do tool cấp. Lệnh test hiện tại dùng path repo tương đối và module/test tại SHA; nếu là fixture local không copy, giữ ghi chú “fixture nội bộ, không có trong bundle”, không tuyên bố tiền đề sẵn có. |
| Fixture basename/tổ chức | reports/AGENT_02_REPORT.md, AGENT_05_REPORT.md, 01–05 report mới, reports/fixture/AGENT_LOCK.md | Chỉ giữ nếu cần tái hiện; ghi fixture read-only không phải branch, không chứa nguồn code/asset công khai. Không tham chiếu path workspace tuyệt đối ở bản public. |
| Tên người quản lý | 26 file chứa tên Product Owner | Dùng “Product Owner” hoặc “Chủ dự án” giữ nguyên vai trò phê duyệt. Chỉ giữ tên nếu user chủ động lựa chọn public. Repo owner handle đã public, giữ link nguồn code. |
| Link URL/branch/SHA | PROJECT_STATE, DEPLOYMENT, RELEASE_LOG, AI_HANDOFF, reports; link đến repo public | Giữ SHA, branch và URL Production để xác định đúng version; Staging URLs có thể cho công chúng truy cập, xác nhận user muốn công khai trước khi giữ, nếu không dùng label hoặc placeholder. Không thêm token query / deploy hook / email. |
| Tài liệu bug/roadmap/config | docs, known issues, MASTER_BACKLOG, DECISION_LOG, agent reports | Đa số dựa trên repo đã public và quyết định game của owner. Công khai nếu scope được duyệt; loại bỏ feedback gốc chứa PII/clip/video, credentials, log raw, dữ liệu không liên quan công việc. Bản audit không tìm thấy email/clip binary. |

Không tạo “secret”, không copy render environment variable values/log, không lấy thông tin cá nhân từ chat/library khác. Tránh đẩy cả workspace (thư mục upload, clips, fixtures thực thi, test output chứa log/PII). Chỉ whitelist Markdown nằm dưới thư mục tài liệu V3 đã review. Bản public là dẫn xuất với chú thích redaction; bản gốc lưu riêng, lịch sử kỹ thuật vẫn giữ bằng SHA.

## 3. Chính sách bốn version / target

Tên version framework V3 khác version game. Không có bằng chứng 4 nhánh hoặc 4 service độc lập. Theo bằng chứng turn deploy trước và source local `prod/server.mjs` dòng 24–28, 49–80, một service Production phục vụ cả hai bundle qua route tách biệt:

| Target ID | Branch | URL người chơi / test | Last-known SHA (không phải HEAD đã refresh) |
|---|---|---|---|
| STAGING-PC | develop | https://badminton-game-k17c.onrender.com/ | f694167254690dbf826916d3123c4b4a48750e38 |
| STAGING-MOBILE | feature/mobile | https://badminton-game-mobile-staging.onrender.com/ | 15f4c3347ae006c3b1c70a4831d291cf4849c501 |
| PRODUCT-PC | main | https://shuttle-legends-play.onrender.com/pc/ | 2f843841f983ec230ded43e0d02b411219fc19c8 |
| PRODUCT-MOBILE | main | https://shuttle-legends-play.onrender.com/mobile/ | 2f843841f983ec230ded43e0d02b411219fc19c8 |

Root Production `/` tự detect User-Agent, platform query và iPad gesture case theo logic server/client. Route tường minh `/pc/`, `/mobile/` dùng để QA riêng và tránh nhầm thiết bị. PC product entry `dist/pc/index.html`, override `game.mjs` và `arena3d.mjs`; mobile và shared module ở `dist/`; cùng origin và WebSocket room service. **Không assume merge develop hay feature/mobile lên main nguyên trạng là đúng:** phải kiểm tra code bị ảnh hưởng ở main dist/pc/ và dist/ theo platform, shared modules, routing, asset compatibility và regression 2 đường dẫn trên cùng candidate.

Quy trình task:
1. Sync Task luôn có cột TARGET = một/nhiều ID trong bốn ở trên; baseline branch+SHA, patch branch/file list, quyền riêng. Có thể một gameplay fix dùng chung nhưng nghiệm thu PC và Mobile riêng; không cấp quyền ghi nhầm file shared.
2. Phân biệt trạng thái kỹ thuật bốn đối tượng: thay đổi local, commit, deploy, QA device. Nếu chỉ sửa một Staging, đánh dấu target kia N/A hoặc unaffected có lý do, không tuyên bố tự đồng bộ. Đánh dấu Production không tác động cho đến duyệt.
3. Mỗi release candidate lập test matrix: Staging PC/Edge/Chrome; Mobile iPhone/Android; Product PC/explicit route và Mobile/explicit route sau khi được phép; root auto detection; compatibility Online nếu scope liên quan. QA mock không thay QA thiết bị.
4. PM duy nhất tích hợp; Production gate duyệt đúng commit main ứng viên và **scope cả 2 route** (vì chung service, cùng commit), không thể phê duyệt “deploy PC only” nếu commit tác động shared modules mà Mobile chưa QA. Nếu muốn phát hành lệch nhịp, thiết kế feature flag và kiểm tra isolation, cần quyết định riêng.
5. Rollback Production main ảnh hưởng cả hai route; báo impact và được phép trước thao tác. Staging rollback đúng nhánh target. Không force-push hoặc auto-promote.
6. Doc 05 cập nhật mapping sau xác minh hiện trạng mới, PM cập nhật backlog/lock/release. Mỗi report ghi 4 target (affected, untouched, N/A), candidate SHA per target và ngày xác minh.

### Các file cần đồng bộ nếu chuyển sang 4 target
- PROJECT_STATE.md, docs/DEPLOYMENT.md, management/RELEASE_LOG.md: bảng 4 target và alias Production root chung.
- management/MASTER_BACKLOG.md, AGENT_PROTOCOL.md, AGENTS.md, templates/TASK_TEMPLATE.md, templates/EXECUTION_REPORT.md, templates/RELEASE_TEMPLATE.md, handoff/SYNC_TASK.md, handoff/SYNC_REPORT.md: field target IDs, candidate SHA per environment, owner/acceptance/reviewer.
- docs/QA_CHECKLIST.md và handoff/AI_HANDOFF.md: 4 test target, source path/route và release gate riêng; Production không thay đổi.
- Các report lịch sử AV-DIVE: giữ quá khứ “2 Staging + Production chung”, bổ sung note Product PC/Mobile là hai route, không sửa số test/mức bằng chứng.
- Không đặt lại lock FREE chỉ vì đã public Markdown.

## 4. Gate công khai GitHub an toàn

- Chỉ xuất bản khi có scope rõ: repo/branch, cây file whitelist và dữ liệu được phép public. Ưu tiên nhánh docs-only (ví dụ docs/multi-agent-v3) không được Render theo dõi, hoặc kho tài liệu riêng nếu user muốn; xác minh mapping service trước tạo commit/push. Không push vào main, develop hoặc feature/mobile chỉ để đồng bộ tài liệu vì có thể trigger deploy.
- Kiểm tra mỗi file copy public: không absolute runtime path, raw secret/PII, deploy-hook, private links; giữ source links/relative link hợp lệ. Giữ tài liệu version V3 và file structure để AI đa nền tảng đọc; ghi rõ không tự điều phối ngoài công cụ hỗ trợ agent.
- Nếu cập nhật file trên branch docs-only đã dùng bởi các AI, PM khóa file quản trị, kiểm HEAD mới nhất và resolve conflict; không dùng force-push; có changelog, file manifest và bằng chứng đọc lại. Thay đổi docs không phải release game.
- Nếu user chỉ cho phép public docs, không thay source code, config, gameplay hoặc deploy. Chỉ công bố link sau khi xác minh branch/commit của đúng file.
- Lượt audit này chỉ đưa đề xuất, không sửa file nguồn V3 hoặc GitHub/Render, không kiểm tra live mới.

