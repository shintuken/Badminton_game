# PM — đồng bộ GitHub 22/12/2026 
Thực thi riêng: PM điều phối; Agent 01 kiểm tệp patch, Agent 02 kiểm version mapping, Agent 05 audit public-safety. Kết quả 24/24 file code/test/docs hotfix trên 2 Staging khớp; Main không đổi. Agent 05 chưa hoàn thành lượt chỉnh copy sau audit; PM áp dụng trực tiếp khuyến nghị đã ghi khi đóng gói, không tuyên bố Agent 05 thực hiện phần sửa này.
Chỉ commit các Markdown framework/brief/report tại nhánh docs/ai-framework-v3, base develop đã kiểm tra. Không merge/ghi code các nhánh game; kiểm repo trước/sau commit. Không deploy. Các báo cáo lịch sử không dùng làm trạng thái live. 
## Bốn target bắt buộc — xác minh GitHub và cấu hình service 22/12/2026 (GMT+7)
| Target | Nhánh | Version nhãn | Source game | SHA HEAD | URL |
|---|---|---|---|---|---|
| PROD-PC (Main PC) | main | 4.11.4 | dist/pc/game.mjs | 2f843841f983ec230ded43e0d02b411219fc19c8 | https://shuttle-legends-play.onrender.com/pc/ |
| PROD-MOBILE (Main Mobile) | main | 5.1.3 | dist/game.mjs | 2f843841f983ec230ded43e0d02b411219fc19c8 | https://shuttle-legends-play.onrender.com/mobile/ |
| STG-PC (Staging PC) | develop | 4.11.4 | dist/game.mjs | f694167254690dbf826916d3123c4b4a48750e38 | https://badminton-game-k17c.onrender.com/ |
| STG-MOBILE (Staging Mobile) | feature/mobile | 5.1.3 | dist/game.mjs | 15f4c3347ae006c3b1c70a4831d291cf4849c501 | https://badminton-game-mobile-staging.onrender.com/ |

Hai bản Main cùng branch/service/SHA nhưng entry và override khác nhau; PC override game.mjs và arena3d.mjs, các module khác dùng chung dist. Root Production tự detect; dùng route tường minh để QA. Hai Staging là service riêng. SHA trên là HEAD đã kiểm tra, không mặc định đồng nghĩa bản runtime live. Không bump nhãn game vì chỉ đồng bộ docs.
