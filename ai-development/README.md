# Shuttle Legends AI Development Framework V3
Điểm vào chung: [AGENTS.md](AGENTS.md). [Protocol](AGENT_PROTOCOL.md) · [Project State](PROJECT_STATE.md) · [Backlog](management/MASTER_BACKLOG.md) · [Session Log](management/SESSION_LOG.md). 
Đây là nhánh tài liệu chung, không phải release game. Tài liệu được lưu dưới ai-development/; đọc từ nhánh docs/ai-framework-v3 trước khi bắt đầu task ở đúng nhánh game. Khi làm việc trên Codex/Antigravity/ChatGPT, tải bản mới nhất của nhánh docs; dùng runner có agent độc lập hoặc báo MANUAL HANDOFF, không mô phỏng. Không tự đọc tên nhánh docs như target game. 
## Bốn target bắt buộc — xác minh GitHub và cấu hình service 22/12/2026 (GMT+7)
| Target | Nhánh | Version nhãn | Source game | SHA HEAD | URL |
|---|---|---|---|---|---|
| PROD-PC (Main PC) | main | 4.11.4 | dist/pc/game.mjs | 2f843841f983ec230ded43e0d02b411219fc19c8 | https://shuttle-legends-play.onrender.com/pc/ |
| PROD-MOBILE (Main Mobile) | main | 5.1.3 | dist/game.mjs | 2f843841f983ec230ded43e0d02b411219fc19c8 | https://shuttle-legends-play.onrender.com/mobile/ |
| STG-PC (Staging PC) | develop | 4.11.4 | dist/game.mjs | f694167254690dbf826916d3123c4b4a48750e38 | https://badminton-game-k17c.onrender.com/ |
| STG-MOBILE (Staging Mobile) | feature/mobile | 5.1.3 | dist/game.mjs | 15f4c3347ae006c3b1c70a4831d291cf4849c501 | https://badminton-game-mobile-staging.onrender.com/ |

Hai bản Main cùng branch/service/SHA nhưng entry và override khác nhau; PC override game.mjs và arena3d.mjs, các module khác dùng chung dist. Root Production tự detect; dùng route tường minh để QA. Hai Staging là service riêng. SHA trên là HEAD đã kiểm tra, không mặc định đồng nghĩa bản runtime live. Không bump nhãn game vì chỉ đồng bộ docs.

**Quy định bắt buộc:** mỗi task và report ghi TARGET (một hoặc nhiều ID trong bốn target), branch + SHA, source/route, quyền, impacted/unaffected/N/A, QA từng target. Nếu người dùng không rõ target, hỏi Product Owner trước khi sửa code hoặc deploy. Không tự mở rộng qua target khác. Mọi thay đổi shared module hoặc main cần đánh giá ảnh hưởng cả Main PC và Main Mobile; deploy main là deploy chung, không được gọi là deploy riêng PC/Mobile. Production cần approval đúng candidate và scope, không tự merge Staging sang main. Chỉ PM cập nhật master state và phối hợp Agent 05. Nhánh `docs/ai-framework-v3` dùng cho hồ sơ Markdown chung, không phải nhánh game, không gắn Render; không merge vào nhánh game chỉ vì đồng bộ tài liệu.
## Audit công bố
- [Fix Bug — đối chiếu đủ 24/24 tệp hotfix](reports/GITHUB-AUDIT-20261222/01_FIX_BUG.md)
- [Logic — mapping bốn target](reports/GITHUB-AUDIT-20261222/02_UPDATE_LOGIC.md)
- [Documentation — audit bản public](reports/GITHUB-AUDIT-20261222/05_DOCUMENTATION.md)
- [PM — báo cáo đồng bộ](reports/GITHUB-AUDIT-20261222/00_PROJECT_MANAGER.md)
- [Báo cáo cũ và brief](reports/previous/): hồ sơ lịch sử; trạng thái lúc viết không thay thế PROJECT_STATE.md.
Bản public giảm thông tin vận hành không cần thiết: runtime aliases, đường dẫn máy và ID Render đã được lược bỏ; báo cáo gốc giữ riêng. 
