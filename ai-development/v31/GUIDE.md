# Shuttle Legends V3.1 — Hướng dẫn vận hành xuyên nền tảng (tiếng Việt)

Ngày chuẩn bị: 22/12/2026 (GMT+7). Framework đồng bộ task/report qua GitHub, không đồng bộ lịch sử chat, không tạo tiến trình nền tự động, không tự deploy. Phiên bản game không đổi khi cập nhật Framework.

## 1. Nhánh và cách ly

- Repo: `shintuken/Badminton_game`.
- Nhánh chuẩn lưu hồ sơ: `docs/ai-framework-v3`. Nhánh kiểm thử V3.1: `docs/v3.1-cross-platform`. Chỉ sau khi PM xác minh và có quyền mới cập nhật nhánh chuẩn. Không dùng nhánh thử làm trạng thái sản phẩm chính thức.
- Main PC (`PROD-PC`) và Main Mobile (`PROD-MOBILE`): cùng `main`, khác source/route; Staging PC (`STG-PC`): `develop`; Staging Mobile (`STG-MOBILE`): `feature/mobile`.
- Theo audit 22/12/2026, ba nhánh game đều có Render auto-deploy bật. Không đẩy bất kỳ commit nào kể cả docs lên nhánh game nếu chưa đánh giá và nhận quyền phù hợp. Không deploy Production hoặc merge Staging sang Main theo Framework này.
- Mỗi AI cần quyền Git thực tế do người dùng cấp, không dùng token của AI khác. Workspace không được chứa token/log riêng tư trong repo public.

## 2. Cài cấu hình vào môi trường thực thi

Cài Git và Node.js (khuyến nghị Node 22 LTS trở lên). Các lệnh dưới đây dùng Bash/Git Bash. Clone hai workspace riêng: một cho Framework/docs và một cho game đúng nhánh mục tiêu. Không copy toàn bộ nhánh docs vào game.

```bash
git clone --branch docs/ai-framework-v3 https://github.com/shintuken/Badminton_game.git SL-framework
git clone --branch develop https://github.com/shintuken/Badminton_game.git SL-game-staging-pc
cd SL-framework
git remote -v
git status --short --branch
git rev-parse HEAD
# Đọc review mã lệnh trước khi chạy.
node ai-development/v31/scripts/install-bootstrap.mjs --repo ../SL-game-staging-pc --target STG-PC
```

Installer fetch nhánh chuẩn trực tiếp từ remote của game checkout; chỉ hoạt động khi nhánh chuẩn đã chứa V3.1. Trước khi đó, dùng nhánh ứng viên để đọc/review hoặc thực thi trên fixture Git cách ly, không thử ghi nhánh chuẩn thật. Ví dụ trên chỉ nhắm Staging PC. Kiểm tra kết quả dry-run; nếu đúng nhánh, đúng scope và sạch, người dùng chủ động cho phép bổ sung local bootstrap:

```bash
node ai-development/v31/scripts/install-bootstrap.mjs --repo ../SL-game-staging-pc --target STG-PC --apply
```

Kiểm tra `git -C ../SL-game-staging-pc status --short --branch` và diff. Installer yêu cầu checkout sạch (bao gồm cả untracked files); lần cài lại dùng clone/worktree mới sạch hoặc xác minh và loại bỏ đúng các file bootstrap đã sinh, tránh xóa công việc khác. Không ghi đè cấu hình hiện có, không dùng `git add .` vô tình stage bootstrap. Không push lên nhánh game. Mở workspace game đúng target trong AI; nếu không thể cài local, mở docs checkout cho tác vụ tài liệu và dùng MANUAL HANDOFF hoặc chỉ đọc ref qua Git. Luôn kiểm tra SHA. Bootstrap cài local chỉ là tập file cấu hình và script; tài liệu còn lại phải đọc trên ref docs, không mặc định chúng hiện diện trên nhánh game.

## 3. Sáu vai trò cùng tên ở hai nền tảng

| Agent | Custom agent | Trách nhiệm |
|---|---|---|
| 00 | sl_pm | Project Manager: chia việc, cấp lock, review, tổng hợp |
| 01 | sl_fix_bug | Fix Bug: tái hiện, root cause, regression |
| 02 | sl_update_logic | Update Logic: engine, gameplay, diving/charge, Online |
| 03 | sl_update_visual | Update Visual: UI, model, animation, VFX |
| 04 | sl_update_sound | Update Sound: BGM, SFX, mixer, thiết lập âm lượng |
| 05 | sl_documentation | Documentation: đối chiếu SHA, cập nhật docs/handoff |

Tên chỉ phục vụ chọn agent. Quyền, phạm vi, source SHA và task thực tế đến từ PM/Sync Task; không phải từ tên.

### Codex (CLI, IDE, ứng dụng local hỗ trợ custom agent)

- Project-scoped file: `.codex/agents/<name>.toml`; đọc AGENTS.md ở root. Không cần ghi đè cấu hình Codex toàn cục hay chọn model cố định. Mỗi file có `name`, `description`, `developer_instructions`.
- Chọn parent permission phù hợp (review-only thì read-only; patch local theo đúng workspace được cấp quyền). Custom agents kế thừa sandbox/approval parent; file TOML không tạo một sandbox riêng.
- Mở lại phiên sau khi cài, xác thực repository/trust theo nhu cầu thực, dùng prompt rõ yêu cầu phân công. Khi dùng Codex CLI tương thích, xem `/subagents` để kiểm tra luồng thực thi. Nếu client không cung cấp custom agent hoặc runtime, dùng quy trình manual ở mục 6.
- Ví dụ prompt gửi PM: “Đọc root AGENTS.md, Sync Framework theo Git SHA mới nhất. Mục tiêu STG-PC, chỉ READ_ONLY. Gọi agent sl_fix_bug và sl_update_logic độc lập; yêu cầu hai agent trao đổi contract, chờ đủ report thực tế rồi tổng hợp; không sửa game, không deploy. Ghi ID thật, test và next step.”
- Không dùng flag bypass approval, không tự trust project cấu hình chưa review.

Tài liệu chính thức: [Codex subagents](https://developers.openai.com/codex/subagents), [AGENTS.md](https://developers.openai.com/codex/guides/agents-md).

### Antigravity (client hiện hành hỗ trợ custom subagents)

- Project-scoped file: `.agents/agents/<name>.md` với YAML frontmatter gồm tên và mô tả, khai báo `mainAgent: true`, `subagent: true`, `model: inherit`, `commandExecutionPolicy: sandbox`. Root `AGENTS.md` làm workspace rule chung. Không dùng thư mục workflow thay cho custom agent.
- Kiểm tra client/version hỗ trợ customization discovery. Restricted Mode có thể ngăn tải customization thực thi; chỉ người dùng được quyết định trust đầy đủ workspace sau khi kiểm tra nội dung. Không thay trust bằng lệnh hoặc tắt sandbox vì gặp lỗi.
- Chọn agent sl_pm nếu UI cho phép; yêu cầu gọi subagent theo tên, chờ kết quả, chuyển tiếp câu hỏi trực tiếp hoặc qua PM. Công cụ gọi subagent tương ứng theo tài liệu là `invoke_subagent`; agent có thể nhắn lại qua công cụ được platform cấp. Không giả lập lệnh/tool nếu UI không hỗ trợ.
- Dùng cùng prompt như Codex. Kiểm tra agent session/activity thật. Không có tính năng trên client đang dùng thì ghi MANUAL HANDOFF.

Tài liệu chính thức: [Custom subagents](https://antigravity.google/docs/subagents/), [Customization discovery](https://antigravity.google/docs/customization-discovery/), [Rules](https://antigravity.google/docs/rules/).

### ChatGPT hoặc AI khác

Dùng root AGENTS.md/role Markdown trong docs ref. Yêu cầu PM spawn agent độc lập thực sự khi runtime hỗ trợ. Nếu các chat riêng lẻ không có kênh truyền tin, người dùng hoặc PM chuyển brief và report theo mẫu; không thể chỉ đặt năm tên chat rồi tự động điều phối.

## 4. Sync Framework, Sync Task, Sync Report

Dùng checkout có Git remote `origin` hợp lệ. Script `ai-development/v31/scripts/sync.mjs` vận hành trên nhánh chuẩn `docs/ai-framework-v3`; trong lần kiểm thử ứng viên, dùng fixture remote tách biệt (không thử ghi nhánh chuẩn thật khi chưa có quyền). Xem script và output chính xác trước khi thực hiện. Các mã SHA trong ví dụ là biến cần thay bằng kết quả thực tế.

```bash
# Từ checkout SL-framework; chỉ đọc trạng thái mới nhất từ remote.
node ai-development/v31/scripts/sync.mjs sync-framework --repo .
```

Lưu docs SHA (`head`) và target SHA (`targets`) trả về. V3.1 lưu machine state trong `ai-development/v31/state/LOCK.json` và mirror/nhật ký Markdown cùng thư mục. Sổ backlog/lock V3 cũ không tự thay đổi bởi CLI; PM phải kiểm tra, đối chiếu và cập nhật có thẩm quyền trước khi cấp task. Chỉ một lock công cụ được giữ trên toàn bộ các target. Đọc lại backlog/lock/task liên quan. Nếu mất mạng, remote sai, lock đã giữ, task không Approved, trạng thái hoặc baseline thay đổi, dừng. Việc task Approved và danh tính/phê duyệt con người phải do PM xác minh; script chỉ kiểm tra tham số và state, không chứng thực thẩm quyền. Không dùng SHA cache để cập nhật. Khi cần đọc snapshot mà không checkout docs vào game, dùng tham số `--out` với một thư mục mới. Script không merge code game.

```bash
# PM cấp task đã được người dùng duyệt; thay giá trị DOCS_SHA/TARGET_SHA thực.
# Đây là cú pháp mẫu, chỉ chạy trên task có thật đúng backlog, không tự duyệt.
node ai-development/v31/scripts/sync.mjs sync-task --repo . \
  --expect "$DOCS_SHA" --task BUG-001 --owner agent01 --target STG-PC \
  --base "$TARGET_SHA" --permission PATCH_LOCAL --approval 'Bằng chứng phê duyệt của Thanh'
```

Sync Task và Sync Report thực sự tạo commit và push **chỉ nhánh tài liệu canonical** khi có quyền Git; chúng không tự cập nhật các file V3 legacy. Nếu chỉ phân tích, thay quyền bằng READ_ONLY. Script hỗ trợ READ_ONLY và PATCH_LOCAL; không cấp quyền push/deploy game. Phê duyệt phải có thật, không phải chuỗi mẫu. Lock không tự hết hạn: PM kiểm tra trạng thái thật trước giải phóng. Agent không tự giành lock của phiên khác hoặc vượt scope.

Agent ACK task, ghi nhận owner/runtime ID thật và phối hợp reviewer; tự kiểm thử, ghi report độc lập (không tạo report dưới tên Agent chưa chạy). Report V3.1 tối thiểu:

```markdown
# Sync Report BUG-001
Task: BUG-001
Target: STG-PC
Agent: agent01
Runtime: ACTUAL / SIMULATED / MANUAL HANDOFF / NOT RUN (chọn chính xác)
Baseline: <SHA thực>
Test: PASS - <lệnh, môi trường, bằng chứng thực>
Handoff: Agent 05 và PM — <việc tiếp theo>
```

Bổ sung branch, source/route, permission, candidate/diff, toàn bộ impact và QA của bốn target, trao đổi thật, owner/reviewer, rollback, hạn chế theo template V3. PASS chỉ khi test chạy và đạt; nếu chưa chạy ghi NOT RUN. Đọc docs SHA mới trước khi gửi:

```bash
node ai-development/v31/scripts/sync.mjs sync-framework --repo .
# PM xác minh report của agent và dùng docs SHA mới nhất.
node ai-development/v31/scripts/sync.mjs sync-report --repo . \
  --expect "$DOCS_SHA" --task BUG-001 --owner agent01 --target STG-PC \
  --status REVIEW --report ./report-BUG-001.md
```

Dùng `--candidate` nếu có SHA thật để ghi nhận (CLI không tự xác minh candidate hoặc tính đúng đắn của test); chỉ thêm `--release` khi PM đã xem report, quy trình cho phép và khóa đúng owner/task cần giải phóng. Không nhầm release lock với release game. Nếu báo conflict/stale SHA, đọc lại, trao đổi chủ sở hữu, không force-push hoặc tự chọn ours/theirs. Nếu script hoặc write permission không có, giữ báo cáo Markdown riêng, báo SYNC_PENDING và bàn giao PM để đồng bộ một người ghi.

## 5. Kiểm tra Markdown khi commit

Validator phải xem staged diff trước commit; nếu patch code mà thiếu report Markdown đúng task/target hoặc không đủ test/handoff, dừng commit. Chạy từ checkout docs với đường dẫn checkout game tường minh:

```bash
# Chỉ khi có task sửa code được duyệt và diff đã stage đúng phạm vi.
node ai-development/v31/scripts/validate-commit.mjs --repo ../SL-game-staging-pc --task BUG-001 --target STG-PC
# Hoặc review range commit xác định bằng SHA:
node ai-development/v31/scripts/validate-commit.mjs --repo ../SL-game-staging-pc --task BUG-001 --target STG-PC --base "$BASE_SHA" --head "$HEAD_SHA"
```

Report Markdown trong staged diff cần trường `Task: BUG-001`, `Target: STG-PC`, `Test: PASS - ...` (hoặc trạng thái trung thực), `Handoff: ...`. Dùng hook pre-commit local nếu đã review và người dùng đồng ý: kiểm tra `git config --get core.hooksPath` và hook đang dùng trước, không ghi đè hook cũ. Hook có thể gọi validator bằng đường dẫn tuyệt đối của checkout Framework, với biến `SL_TASK` và `SL_TARGET`. Không tự cài hook; hook local có thể bị bỏ qua và không tương đương branch protection. Không push nhánh game/deploy mà chưa có quyền riêng.

## 6. Bàn giao khi chuyển AI

1. Agent A kiểm tra diff, test, viết report riêng, gửi PM + 05. PM đối chiếu và Sync Report đúng SHA vào docs. Nếu lỗi, lưu report và ghi SYNC_PENDING, không nói đã đồng bộ.
2. Người dùng mở nền tảng B đúng checkout/target, gửi: “Tiếp tục task [ID thật], nhận bàn giao Framework V3.1. Fetch ref GitHub mới nhất, đọc root AGENTS.md, vai trò và Sync Report; báo SHA, lock và quyền. Không sửa ngoài scope.”
3. B đọc latest docs, báo ACK hoặc BLOCKED, gọi đúng tên agent bằng runtime nếu hỗ trợ. Nếu lock còn của A, chờ PM giải phóng hoặc xử lý theo quyền; không tự chiếm khóa.
4. Nếu nền tảng chỉ có một chat không có agent runtime, gửi brief từng vai trò sang phiên khác; nhận report riêng từ từng phiên. Đánh dấu MANUAL HANDOFF; không gọi là ACTUAL multi-agent.
5. PM rà lại state, SHA, các task OPEN/REVIEW/BLOCKED, conflict, evidence, test và next step. Agent 05 cập nhật tài liệu, nhưng không tự ký QA/release.

## 7. Giới hạn xác minh

Cấu trúc file được đối chiếu tài liệu chính thức hai nhà cung cấp; runtime thật tùy client, phiên bản, trust, quyền và tài khoản. Kiểm thử local fixture chỉ chứng minh cơ chế dữ liệu/guard; không chứng minh native IDE/CLI đã spawn agent trên thiết bị của Thanh. Kiểm thử live phải xác nhận riêng, không được chuyển NOT RUN thành PASS. Không công bố link test game mới chỉ vì tài liệu thay đổi.
