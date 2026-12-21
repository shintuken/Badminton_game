# SFX V3 — 21/12/2026
- Product (main, PC + Mobile), PC Staging (develop) và Mobile Staging (feature/mobile): tích hợp 9 WAV mono 48 kHz từ badminton_v3_sfx_9.zip, nguyên bản tại dist/audio/hit-v3/ (268812 byte).
- Tạt cầu: hit_drive; Smash/đòn mạnh: hit_heavy; Perfect Smash/đòn mạnh Perfect: hit_perfect_smash. Mỗi nhóm random 3 variant, không phát trùng liên tiếp. Phông, giao, bỏ nhỏ, gài lưới, voice, BGM, các hiệu ứng được giữ nguyên. Giữ gain hiện có; tốc độ mẫu mới 1.0, vẫn có jitter nhỏ.
- Config: dist/sfx-sheet.mjs (mode, active, volume, rate, files); GD Hub / SFX của Staging tự thấy các nhóm mới. Cấu hình đã lưu của hit_heavy vẫn được áp dụng; Reset SFX trong Staging nếu muốn về mặc định.
- Test: node test-sfx-v3.mjs (WAV headers, 9 variants, routing qua audio mock, kiểm tra các nhóm cũ). Không đổi gameplay, UI, version routing hay URL deploy. Nghe thử trên thiết bị thực tế sau khi deploy.
