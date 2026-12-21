# Shuttle Legends – Brief VFX assets
Agent Update Visual · 21/12/2026 · PC develop / Mobile feature/mobile

## Định hướng

Fantasy chibi, nét sáng sạch, độ tương phản dễ đọc từ camera chéo; người chơi luôn theo dõi được cầu, đường biên và hướng đối thủ. Giữ cơ chế hiện hành, effect chỉ diễn giải trạng thái engine. Tất cả kích thước/thời lượng dưới đây là đề xuất art để review, trừ các giá trị được ghi rõ là hiện hành. Audit dựa trên code render, chưa chụp gameplay từng effect.

## VFX gameplay ưu tiên

| Mã | Ưu tiên | Hiện trạng | Brief asset cần giao |
|---|---|---|---|
| FX-01 | P0 | Kael crater: đĩa tối dẹt, hai vòng cam, 7 tia nứt | Lỗ đất cháy có lòng tối tạo cảm giác lõm, viền đá nứt gãy bất đối xứng và mép đỏ cam, ember nhỏ bay lên. Mesh thấp hoặc texture alpha dưới chân; rìa hitbox bán kính 0,75 world unit hiện hành phải rõ, tối đa 2/set theo logic. Không che biên sân. Ba trạng thái impact (0,25s), stable (đến khi logic xóa), fade (0,3s) |
| FX-02 | P0 | Vệt sáng từ đoạn beam/cyl, core và glow chồng nhau | Trail dạng ribbon/strip dọc quỹ đạo thực, đầu sáng gần cầu, đuôi thu nhỏ và alpha giảm. Hai lớp core kem trắng + halo màu, texture UV gradient; không để vệt đứt đoạn, không biến thành laser che cầu. Kèm bản low mobile |
| FX-03 | P0 | Cú clear/drop/net/drive/smash khác type, còn cần phân biệt bằng mắt | Clear: vệt cung cao mảnh trắng xanh, độ lưu trung bình. Drop: thoáng, giọt sáng mềm và đuôi ngắn. Net: vài spark nhỏ ở đầu vợt. Drive: vệt ngang thon và rõ. Smash: streak nén mạnh dài nhanh, chớp contact cam trắng; màu/độ dài phụ thuộc loại cú, không làm đổi trajectory |
| FX-04 | P0 | Strike/Perfect có shock/particle | Impact burst tại vị trí đầu vợt/cầu 0,08–0,18s; vòng bung nhẹ, 4–8 tia chéo, lõi sáng 1 frame. Perfect thêm outline ngắn; Good nhẹ hơn. Không flash full màn hình, không faking vị trí contact |
| FX-05 | P0 | Dash trail/afterimage | 2–3 bóng mờ hình tướng hướng sau, fade 0,12–0,22s, dust gọn chân; không tạo silhouette che đối phương. Cùng variant tông hero, performance low chỉ 1 bóng |
| FX-06 | P0 | Dive/Lunge notice + shock tròn | Dive: vệt lướt sát sân theo hướng cứu cầu, dust/speed line nhẹ lúc vươn, shock nhỏ lúc cứu thành công, giảm mạnh khi đứng dậy. Lunge ít particle hơn. Không render khi dash hụt |
| FX-07 | P1 | Model cầu/landing marker | Form lông cầu cute nhưng rõ nút bấc; emissive nhẹ, halo nhỏ không che hình thể; phân biệt marker cầu rơi với crater; khi giao cầu hiển thị theo state hiện tại, không lộ cầu sớm |
| FX-08 | P1 | Charge HUD cong / nộ | Arc fill rõ theo % J/K, đạt max phát pulse một lần; khi dash/hit/release hủy đúng chargeInput; không dựng màu trên vợt như feedback cũ. Rage 100 halo nhẹ quanh thân, tránh nhầm dash cooldown |
| FX-09 | P1 | Điểm rơi/điểm số | Ring landing mảnh, thu kích thước dần; contact sân ít bụi/hạt, chớp ngắn ở đúng vị trí. Không vẽ Perfect nếu miss/out; không che đường biên |
| FX-10 | P2 | Celebration/emotion | Bông tuyết/lửa/gió/bụi đá/tia điện nhỏ sau tướng khi thắng set, emote sticker chibi ngoài vùng cầu, fade trước rally. Giữ ưu tiên billboard dễ đọc, không chồng HUD/mobile controls |

## Ultimate của 5 tướng

| Mã | Tướng | Mô tả logic hiện hành | Brief art |
|---|---|---|---|
| FX-11 | Lyra – Hàn Băng Phong Tỏa | Qua lưới áp làm chậm đối phương | Tinh thể băng nhỏ quay quanh cầu, trail trắng xanh nhạt; khi frost áp dụng thì ring băng dưới chân mục tiêu và tuyết ở gót, tan đúng thời điểm hết slow. Không flash chói mắt (yêu cầu cũ đã đổi). Palette #74D9FF, #D9F7FF |
| FX-12 | Kael – Hỏa Long Phá Địa | Tự cường hóa smash khi đủ nộ, có thể tạo crater; hoàn nộ nếu bị đỡ | Hỏa long cách điệu dạng đầu rồng lửa ngắn, không che cầu; đuôi đỏ cam có lõi kem sáng, impact ground kích FX-01 đúng sự kiện crater. Nếu được trả cầu, effect refund nhỏ quanh Kael. Palette #FF7844, #FFC65B |
| FX-13 | Zephyr – Phong Vũ Đảo Nhịp | Đổi hướng giữa đường khoảng 30°, nhịp sau chậm 15% | Hai vòng xoáy gió hẹp bao đường cầu; khi tempo đổi hướng, quạt gió bật ngang tại vị trí thực, trail sau đổi hướng ngắt nhẹ và rút bớt cường độ; không vẽ đường bay giả. Palette #6DF6C3, #E9FFCF |
| FX-14 | Titan – Đại Địa Phản Kích | Tăng tầm đỡ/tốc độ có thời hạn, phản đòn smash | Vòng phù văn sát chân thể hiện vùng phòng thủ, vài mảnh đá nhỏ xoay quanh hông; khi counter, sóng ép vàng đồng từ vợt. Không làm khiên kín che thân hay giả hitbox. Palette #FFC36B, #B67639 |
| FX-15 | Volt – Phân Thân Chi Thuật | Cầu thật không hiệu ứng đặc biệt, cầu giả mờ kèm sét; opacity cầu giả code hiện .18 | Decoy mesh trong mờ tím, nhiễu điện nhỏ (không làm nó rõ hơn cầu thật); khi biến mất dissolve vài spark tím. Giữ hướng và khoảng cách dựa trên state decoy, không tăng độ mờ bằng cách đổi logic. Palette #C49BFF, #EBD9FF |
| FX-16 | 5 cinematic riêng | Cut presentation hiện .68s, có lớp ultimate procedural | Backplate/rune/cung năng lượng theo từng hero. Mở nhanh, một điểm nhấn, tắt sạch; tôn silhouette chibi/splash art bản quyền dự án. Không thêm pause logic hay kéo dài cut; bản low giữ pose, aura đơn giản |

## Giao file cho code integration

- Mỗi mã có folder riêng: source .blend nếu có mesh, GLB vật thể, texture PNG/WebP RGBA nền trong, flipbook sprite sheet 4x4 hoặc 8x8 nếu cần, ảnh xem trên nền sáng và tối, MP4 1x/0,25x. Kèm manifest tên, kích thước chuẩn, pivot, trục, số frame, thời lượng, loop, blend mode, low/high.
- Crater pivot tâm sàn, Y-up khi xuất GLB, chuẩn bán kính 1 rồi runtime scale bằng h.radius. Không bake lighting/màu sàn cứng; asset nhìn rõ ở cả 4 venue. Ribbon texture grayscale alpha đủ cho shader đổi tint; thống nhất UV dọc đầu → đuôi.
- Mesh không rig nếu VFX tĩnh. Tránh particle Blender phải chạy realtime, bake flipbook/mesh/texture. Dùng transparent additive cho glow, alpha blend cho bụi/crater; tránh nhiều lớp trong suốt phủ rộng.
- Ngân sách đề xuất cho bản mobile: texture effect 256–512 px, atlas chung nếu được, mỗi crater mesh ≤800 triangles, burst ≤12 particle thấy rõ, trail ≤12 segment hoặc ribbon tương đương, dùng pool/instancing. PC có thể tăng mật độ sau khi đo hiệu năng. Đây là giới hạn art thử nghiệm, cần profile trên máy thật.
- Kiểm ở viewport ngang mobile, 4 sân, cả 2 phía, effects low/softFlash, camera khi ultimate, camera replay, khi hai skill trùng. VFX theo trạng thái host/snapshot, không tự đoán hit/score hoặc kéo duration buff. Test 10 phút không tăng bộ nhớ liên tục.
- Thứ tự đặt hàng: FX-01 + FX-02/03 + FX-04 → FX-05/06 → FX-11 đến FX-15 → các effect UI/cinematic. Làm mẫu crater và trail trước để thống nhất art.

## Prompt dùng chung cho Antigravity / Blender / trình tạo texture

Tạo VFX nguyên bản cho Shuttle Legends, game cầu lông chibi fantasy 3D, camera chéo cao. Dựa trên mã FX và mô tả trong bảng; giữ chân trời sân sạch, lõi cầu luôn nhìn được, silhouette rõ, palette đúng hero. Asset phải tái sử dụng được trong Three.js, có pivot và thông số timing, bản low mobile. Xuất texture RGBA nền trong hoặc GLB tối ưu, source chỉnh sửa, video contact/loop/fade, ảnh ở nền sáng/tối. Không thay đổi logic, hitbox, thời gian cầu, điểm số hay cooldown. Không tạo VFX giống hệt thương hiệu/game khác.
