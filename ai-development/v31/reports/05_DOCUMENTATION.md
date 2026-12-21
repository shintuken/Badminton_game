# Agent 05 — Documentation: Framework V3.1

- Task: FW31-PLATFORM-DOCS
- Target: DOCS_ONLY — không sửa game; PROD-PC, PROD-MOBILE, STG-PC, STG-MOBILE đều unaffected về source và release, QA runtime game N/A do không chạy.
- Runtime: ACTUAL — Agent 05 là subagent độc lập trong phiên ChatGPT multi-agent này; nhận yêu cầu từ PM và trao đổi với Agent Sync Engine, QA, Visual, Sound. Không tự gán ID nền tảng bên ngoài chưa có.
- Scope: tạo cấu hình, bootstrap và hướng dẫn; không GitHub write, không Render write/deploy, không commit game.
- Baseline: kế thừa nội dung V3 từ bộ file `v3_github_public/ai-development/` trong workspace; chính PM kiểm chứng SHA nhánh thật. Không tuyên bố đã đọc Git ref live trong checkout riêng vì workspace Agent 05 không là Git repo.

## Kết quả

- Root `AGENTS.md`: fetch/read nhánh tài liệu, target mapping, quyền, agent độc lập, fail-closed; không merge docs vào game. Đọc máy state V3.1 và sổ V3, ghi rõ trách nhiệm PM đối chiếu.
- Codex: 6 standalone TOML dưới `.codex/agents/`, có ba trường bắt buộc name, description, developer_instructions. Không override permission/model.
- Antigravity: 6 Markdown custom subagents dưới `.agents/agents/`, YAML frontmatter name, description, mainAgent, subagent, model inherit, commandExecutionPolicy sandbox. Không thay trust hoặc tự rộng quyền.
- `ai-development/v31/GUIDE.md`: hướng dẫn tiếng Việt cài local, gọi native agent, sync, validator, manual handoff; khẳng định không tự truyền trí nhớ giữa các AI, không tự deploy.

## Dẫn nguồn chính thức, kiểm tra 22/12/2026 GMT+7

- OpenAI: https://developers.openai.com/codex/subagents — standalone TOML, trường bắt buộc, vị trí project scoped; agent dùng sandbox và approval của parent, không tự đặt lại qua file custom.
- OpenAI: https://developers.openai.com/codex/guides/agents-md — bootstrap hướng dẫn dự án.
- Google: https://antigravity.google/docs/subagents/ — định dạng và discovery custom agent, trường YAML, invoke_subagent, command policy.
- Google: https://antigravity.google/docs/customization-discovery/ — vị trí và trust workspace; Restricted Mode có thể ngăn custom executable.
- Google: https://antigravity.google/docs/rules/ — workspace rule AGENTS.md.

## Trao đổi thực tế

1. PM xác nhận ba nhánh main/develop/feature/mobile tương ứng bốn target và Render autoDeploy bật; nhánh ứng viên docs/v3.1-cross-platform, canonical docs/ai-framework-v3; installer dry-run mặc định, apply local.
2. Sync Engine gửi các cờ CLI, báo state V3.1 độc lập V3 legacy; báo không có xác thực cam kết approval/test, chỉ ghi docs branch và lock không timeout. Documentation đưa vào guide.
3. QA gửi validator CLI cùng schema Task/Target/Test/Handoff; Documentation đưa đúng cấu trúc vào guide.
4. Visual báo installer local fixture 4 target PASS, dist không đổi, không stage/commit; lưu ý dirty checkout và local bootstrap thiếu docs ref. Sound báo parse config PASS, không chạy runtime audio/IDE, cảnh báo auto-deploy dù docs-only. Documentation bổ sung tách rõ fixture với runtime thật.

## Kiểm thử và hạn chế

Test: PASS - Python tomllib và PyYAML parse 6 TOML + 6 YAML, đủ 6 tên unique trùng khớp hai nền tảng, trường bắt buộc, mô tả giống nhau, Antigravity sandbox, không thiết lập override permission trong Codex.

- ACTUAL static schema check: PASS. Chưa chứng minh khả năng spawn custom agent trong client của người dùng.
- Codex CLI hiện có bản 0.172.0-alpha.2, kiểm tra `codex --version` thành công. Thử command local `codex debug prompt-input` trong Git fixture riêng bị lỗi read-only file system (os error 30); không bypass, native config discovery và native custom-agent dispatch: NOT RUN/BLOCKED.
- Antigravity: không phát hiện binary `antigravity` hay `agy`; native dispatch NOT RUN.
- ACTUAL ChatGPT collaboration: trao đổi giữa các agent thật; không tuyên bố trực tiếp chạy Codex/Antigravity.
- Sync handoff end-to-end native giữa hai client: NOT RUN; dữ liệu fixture do QA báo riêng.
- No game test, no merge, no push, no deploy từ Agent 05.

Handoff: PM rà soát staged diff, commit đúng nhánh tài liệu candidate; chỉ cập nhật canonical khi đã QA/duyệt. Khi tiếp tục, Thanh có thể cài bootstrap local rồi thử native discovery/dispatch trên từng client, lưu kết quả trong report riêng. Không push nhánh game do Render auto-deploy; nếu native runtime không hỗ trợ thì MANUAL HANDOFF.

Rollback: chỉ hoàn nguyên file cấu hình/hướng dẫn Framework thuộc phạm vi sau khi đối chiếu diff; không động tới source hoặc nhánh game.
