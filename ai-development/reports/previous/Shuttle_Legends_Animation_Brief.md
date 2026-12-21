# Shuttle Legends – Brief animation cho Antigravity / Blender
Ngày 21/12/2026 · PC develop / Mobile feature/mobile · Agent Update Visual

## Mục tiêu

Chibi 3D Fantasy, cử chỉ thể thao, động tác có trọng lượng, nhanh và đọc được ở camera thi đấu. Tái sử dụng 5 model hiện tại. Mỗi asset là một action độc lập, dễ thay thế. Bản audit này dựa trên mapping clip, rig và điều kiện gameplay trong source, chưa xem render từng animation trên từng nhân vật. Vấn đề tay dính đầu là feedback từ người chơi; các mục còn lại là điểm cần QA/nâng cấp, không khẳng định mọi clip đã hỏng.

## Danh sách đặt hàng

| Mã | Ưu tiên | Clip/nhóm hiện tại | Animation cần giao | Brief hành động và tiêu chí nghiệm thu |
|---|---|---|---|---|
| AN-01 | P0 | cheer/clap/dance_05/jump/sing_03 | Win_Point 5 biến thể | 1,25s, nắm tay trái/giơ vợt thấp ngang vai; torso ngẩng, bước chân nhỏ; không xuyên mặt/tóc/đầu, không vỗ tay xuyên vợt; trở lại ready |
| AN-02 | P0 | Cùng nhóm thắng + procedural emotionPose | Win_Set 5 biến thể | 3–4s, đặc trưng từng hero, một cao trào rồi hạ tay; không giậm/chân trượt; không xoay người khiến máy quay mất pose |
| AN-03 | P0 | defeat_02/defeat_03/cry/complain_02/complain_01 | Lose_Point / Lose_Set | Ngắn: thở dài/chạm hông bằng tay trái; dài: cúi nhẹ, lắc đầu, trấn tĩnh; vợt luôn trong tay phải; complain_01 chưa có trong whitelist companion, kiểm tra fallback |
| AN-04 | P0 | pitch_baseball cắt 1,38–2,10s thành smash nếu thiếu clip | Smash_Overhead, Jump_Smash | Xoay vai, vợt ra sau đầu có khoảng hở, chuyển hông, chạm cầu ở phía trước trên cao, follow-through chéo thân, tiếp đất ổn; tránh motion ném bóng |
| AN-05 | P0 | J, K procedural stroke | Clear_Overhead, Drop_Overhead, Net_Soft, Drive_Forehand, Drive_Backhand | 5 clip riêng, khác silhouette/biên độ; Clear vung rộng, Drop vung gọn nhưng cùng preparation để khó đoán; net bước thấp tay mềm; Drive ngang nhanh |
| AN-06 | P0 | Dive_Save_Forward, Forward_Left, Forward_Right, Left, Right | 5 hướng dive cải tiến | 1,25–1,55s, chạm cầu gần 1/3 clip, hạ hông, đẩy chân, vươn tay cầm vợt, chạm sân bằng hông/tay trái hợp lý, thu chân đứng dậy; không xuyên sàn, không lăn qua sân |
| AN-07 | P0 | Lunge procedural | Lunge_Front, Lunge_Left, Lunge_Right | Một bước dài, chân dẫn chạm đất, tay phải vươn, thu người về; đuôi animation khớp recovery game, không tạo thêm dịch chuyển |
| AN-08 | P1 | run/walk hoặc đảo clip khi lùi | Run_Fwd/Back/Left/Right, Walk, Split_Step | 0,6–0,9s loop, các bước đạp sân rõ, không lùi bằng cách chạy ngược máy móc; vợt ở tư thế thủ, đầu hướng cầu |
| AN-09 | P1 | dash procedural + bóng mờ | Dash_Front/Back/Left/Right | 0,25–0,45s, hạ trọng tâm, lao theo hướng, hãm bằng chân; không root motion, transition sang dive hoặc run |
| AN-10 | P1 | wait/idle, charge feel | Ready_Idle, Serve_Ready, Charge_Ready | Gối hơi khuỵu, tay trái cân bằng, vợt trước thân; tích lực không giơ sẵn vợt lên đầu, chỉ tăng độ căng cơ thể nhẹ; loop mượt |
| AN-11 | P1 | serve | Serve_Low, Serve_High | Tay trái giữ cầu trước mặt vợt, buông đúng nhịp, vợt phải quét lên; không chồng 2 tay hoặc vợt xuyên đùi |
| AN-12 | P1 | ultimate/cut procedural | 5 Ultimate_Pose + FollowThrough | 0,68s cinematic theo game hoặc clip dài để cắt; pose riêng hero; khớp tiếp xúc shuttle; không thêm thời gian khóa gameplay |
| AN-13 | P2 | standing_relax/turn trong chọn tướng | Select_Idle, Select_Turn, Intro_Ready | Idle mang cá tính, xoay 360 xem model không nhấc/đạp xuyên sàn, vợt không khuất mặt |
| AN-14 | P2 | tension / loss / cooldown | Tension_Idle, Recovery_Low, Recovery_Smash | Nhìn cầu, thở nhẹ, posture ổn; không thêm recovery logic, dùng blend khi game cần |

## Các biến thể riêng

| Tướng | Thắng điểm / thắng set | Thua | Tuyệt kỹ |
|---|---|---|---|
| Lyra | Mỉm cười, tay trái vẽ bông tuyết nhỏ / xoay cổ tay thanh lịch | Thở nhẹ, hạ mắt, nghiêng đầu | Vợt vẽ cung băng ngang, mắt hướng đối thủ, không đưa tay xuyên tóc |
| Kael | Nắm tay trái dứt khoát / bước mạnh, giơ vợt chếch | Bực, siết nắm tay ngang hông | Tư thế đập trên đầu, xoay hông, kết thúc vợt chéo thân, năng lượng hỏa diệm |
| Zephyr | Bật một bước nhỏ / xoay nhanh rồi đáp | Giật mình, nhún vai | Pivot và cắt vợt chéo hai nhịp, wind-up ngắn |
| Titan | Gõ ngực bằng tay trái / stance vững, giơ quyền thấp | Cúi đầu, chỉnh tư thế chắc chắn | Chắn cầu, hạ trọng tâm, phản công mạnh |
| Volt | Nháy mắt, dấu V tay trái ngoài đầu / bật nhảy tinh nghịch | Phồng má, nhún vai | Feint, flick cổ tay, tách bóng giả, thân hướng cầu thật |

## Kỹ thuật bàn giao Blender

- Dùng model và armature có sẵn của dự án. Giữ hierarchy/tên bone Mixamo (mixamorig:Hips, Spine, RightHand...), rest pose và skin weights. Không thay rig nhân vật để tránh ảnh hưởng các clip khác. Chiều cao trong game Lyra 1,66; Kael/Zephyr/Volt 1,68; Titan 1,76.
- Vợt attach RightHand ở game. Lyra có reverseGrip riêng; kiểm tra hướng mặt vợt. Không bake thêm vợt thứ hai. Tay trái được tự do. Kiểm tra mesh tóc, đầu lớn, vai, giáp, chân, vợt; dùng collision proxy theo từng nhân vật.
- In-place root motion, trục lên Y khi export glTF, sàn local y=0, không scale armature tùy tiện. Độ cao pelvis có thể thay đổi tự nhiên. Actor chuyển động do engine nên animation không dịch root theo sân. Chốt frame đầu/cuối ready pose phù hợp blend.
- FPS đề xuất 30; đặt key rõ anticipation/contact/follow-through, IK tay/chân trong Blender rồi bake action vào deform bones; không bắt runtime chạy constraint Blender. Giữ action loop cho idle/run; one-shot cho smash/dive/celebration. Xuất GLB action theo naming và map tên mới trong game, không tự thay tên hiện tại thiếu handoff. 5 clip Dive_Save_* giữ tên, duration 1,25–1,55 và ít nhất 20 tracks.
- Kiểm cả camera mặc định lẫn mirror P2, squash nhẹ tùy tướng, 5 nhân vật, PC và mobile ngang. Không sửa gameplay để khớp motion. Nộp .blend, GLB animation-only (hoặc GLB rig theo workflow companion), danh sách action, frame tiếp xúc, frame cuối, video mp4/gif front/side/ingame.
- QA ưu tiên AN-01/02 nhìn frame tay đỉnh pose; AN-04 kiểm mặt vợt tiếp xúc cầu; AN-06 kiểm head/ground, không chân trượt; xem 0,25x và 1x tốc độ; tải vào game bằng branch riêng. Cấm gộp clip chưa QA vào shared_anims.glb trên production.

## Prompt dùng chung

Tạo animation thể thao cầu lông nguyên bản cho nhân vật chibi 3D Fantasy của Shuttle Legends. Dùng armature và rest pose trong GLB gốc; giữ vợt tay phải, không xuyên đầu/tóc/giáp, không thay model hoặc gameplay. Tạo action theo mã và brief, key anticipation/contact/follow-through rõ, root in-place, bake 30fps, kiểm pose ở camera chéo ingame và bên đối diện. Xuất file Blender + GLB tương thích rig hiện có và video preview; đánh dấu frame contact và cung cấp mapping action. Làm một clip mẫu cho Lyra trước, kiểm tra với Kael/Titan vì khác hình thể, rồi nhân rộng từng biến thể.
