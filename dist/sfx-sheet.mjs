// SHUTTLE LEGENDS • SFX Sheet (Bảng quản lý & test âm thanh)
// Chỉ cần đổi mode ('random' | 'fixed' | 'streak'), active (0=A, 1=B, 2=C),
// volume (0..1.5), rate, hoặc đường dẫn file rồi F5 trình duyệt để test ngay.
// Hoặc bấm nút "Cài đặt -> Bảng test & chọn SFX" trong game để nghe & thay file trực tiếp.
export const SFX_SHEET = {
  // === 1. Đánh & Đập cầu ===
  hit_light: {
    label: 'Đánh cầu thường (Phông / Giao)',
    mode: 'random', active: 0, volume: 0.85, rate: 1.02,
    files: [
      'audio/hit/sfx_badminton_racket_smash_04_tight.wav',
      'audio/hit/sfx_badminton_racket_smash_07_deep_dry.wav',
      'audio/hit/sfx_badminton_racket_smash_11_deep_string.wav',
    ],
  },
  hit_drive: {
    label: 'Tạt cầu (Drive)',
    mode: 'random', active: 0, volume: 0.85, rate: 1.0,
    files: [
      'audio/hit-v3/sfx_drive_01.wav',
      'audio/hit-v3/sfx_drive_02.wav',
      'audio/hit-v3/sfx_drive_03.wav',
    ],
  },
  hit_heavy: {
    label: 'Đập cầu mạnh (Smash / Charged / Ult)',
    mode: 'random', active: 0, volume: 1.05, rate: 1.0,
    files: [
      'audio/hit-v3/sfx_smash_01.wav',
      'audio/hit-v3/sfx_smash_02.wav',
      'audio/hit-v3/sfx_smash_03.wav',
    ],
  },
  hit_perfect_smash: {
    label: 'Đập cầu Perfect',
    mode: 'random', active: 0, volume: 1.05, rate: 1.0,
    files: [
      'audio/hit-v3/sfx_perfect_smash_01.wav',
      'audio/hit-v3/sfx_perfect_smash_02.wav',
      'audio/hit-v3/sfx_perfect_smash_03.wav',
    ],
  },
  drop: {
    label: 'Bỏ nhỏ (Drop)',
    mode: 'random', active: 0, volume: 0.90, rate: 1.0,
    files: [
      'audio/pack/sfx_drop_a.wav',
      'audio/pack/sfx_drop_b.wav',
      'audio/pack/sfx_drop_c.wav',
    ],
  },
  net: {
    label: 'Gài lưới (Net)',
    mode: 'random', active: 0, volume: 0.90, rate: 1.0,
    files: [
      'audio/pack/sfx_net_a.wav',
      'audio/pack/sfx_net_b.wav',
      'audio/pack/sfx_net_c.wav',
    ],
  },
  shuttle_floor: {
    label: 'Cầu rơi chạm sàn',
    mode: 'random', active: 0, volume: 0.85, rate: 1.0,
    files: [
      'audio/pack/sfx_shuttle_floor_a.wav',
      'audio/pack/sfx_shuttle_floor_b.wav',
      'audio/pack/sfx_shuttle_floor_c.wav',
    ],
  },
  net_hit: {
    label: 'Cầu chạm lưới',
    mode: 'random', active: 0, volume: 0.85, rate: 1.0,
    files: [
      'audio/pack/sfx_net_hit_a.wav',
      'audio/pack/sfx_net_hit_b.wav',
      'audio/pack/sfx_net_hit_c.wav',
    ],
  },

  // === 2. Hành động & Gồng lực ===
  dash: {
    label: 'Lướt nhanh (Shift Dash)',
    mode: 'random', active: 0, volume: 0.90, rate: 1.0,
    files: [
      'audio/pack/sfx_dash_a.wav',
      'audio/pack/sfx_dash_b.wav',
      'audio/pack/sfx_dash_c.wav',
    ],
  },
  charge_max: {
    label: 'Gồng đầy MAX Charge',
    mode: 'random', active: 0, volume: 0.95, rate: 1.0,
    files: [
      'audio/pack/sfx_charge_max_a.wav',
      'audio/pack/sfx_charge_max_b.wav',
      'audio/pack/sfx_charge_max_c.wav',
    ],
  },

  // === 3. Ghi điểm & Cổ vũ ===
  score_streak: {
    label: 'Ghi điểm (Chuỗi 1 → 4+)',
    mode: 'streak', active: 0, volume: 0.92, rate: 1.0,
    files: [
      'audio/score/sfx_score_streak_01.wav',
      'audio/score/sfx_score_streak_02.wav',
      'audio/score/sfx_score_streak_03.wav',
      'audio/score/sfx_score_streak_04.wav',
    ],
  },
  cheer: {
    label: 'Khán giả Cheer (Điểm thắng cuối trận)',
    mode: 'random', active: 0, volume: 1.0, rate: 1.0,
    files: [
      'audio/cheer/sfx_cheer_07_quick_win.ogg',
      'audio/cheer/sfx_cheer_13_rally_applause.ogg',
      'audio/cheer/sfx_cheer_14_rally_final_whoop.ogg',
    ],
  },

  // === 4. Ultimate 5 tướng ===
  ult_lyra: {
    label: 'Ultimate · Lyra (Băng)',
    mode: 'random', active: 0, volume: 1.0, rate: 1.0,
    files: [
      'audio/pack/sfx_ult_lyra_a.wav',
      'audio/pack/sfx_ult_lyra_b.wav',
      'audio/pack/sfx_ult_lyra_c.wav',
    ],
  },
  ult_kael: {
    label: 'Ultimate · Kael (Hỏa)',
    mode: 'random', active: 0, volume: 1.0, rate: 1.0,
    files: [
      'audio/pack/sfx_ult_kael_a.wav',
      'audio/pack/sfx_ult_kael_b.wav',
      'audio/pack/sfx_ult_kael_c.wav',
    ],
  },
  ult_zephyr: {
    label: 'Ultimate · Zephyr (Phong)',
    mode: 'random', active: 0, volume: 1.0, rate: 1.0,
    files: [
      'audio/pack/sfx_ult_zephyr_a.wav',
      'audio/pack/sfx_ult_zephyr_b.wav',
      'audio/pack/sfx_ult_zephyr_c.wav',
    ],
  },
  ult_titan: {
    label: 'Ultimate · Titan (Thổ)',
    mode: 'random', active: 0, volume: 1.0, rate: 1.0,
    files: [
      'audio/pack/sfx_ult_titan_a.wav',
      'audio/pack/sfx_ult_titan_b.wav',
      'audio/pack/sfx_ult_titan_c.wav',
    ],
  },
  ult_volt: {
    label: 'Ultimate · Volt (Lôi)',
    mode: 'random', active: 0, volume: 1.0, rate: 1.0,
    files: [
      'audio/pack/sfx_ult_volt_a.wav',
      'audio/pack/sfx_ult_volt_b.wav',
      'audio/pack/sfx_ult_volt_c.wav',
    ],
  },

  // === 5. Flow trận đấu & Jingles ===
  vs_loading: {
    label: 'Loading 1v1 (2 tướng bay vào VS)',
    mode: 'random', active: 0, volume: 0.95, rate: 1.0,
    files: [
      'audio/pack/sfx_vs_loading_a.wav',
      'audio/pack/sfx_vs_loading_b.wav',
      'audio/pack/sfx_vs_loading_c.wav',
    ],
  },
  round_banner: {
    label: 'Banner ROUND 1/2/3',
    mode: 'random', active: 0, volume: 0.95, rate: 1.0,
    files: [
      'audio/pack/sfx_round_banner_a.wav',
      'audio/pack/sfx_round_banner_b.wav',
      'audio/pack/sfx_round_banner_c.wav',
    ],
  },
  start_banner: {
    label: 'Banner START!',
    mode: 'random', active: 0, volume: 0.95, rate: 1.0,
    files: [
      'audio/pack/sfx_start_banner_a.wav',
      'audio/pack/sfx_start_banner_b.wav',
      'audio/pack/sfx_start_banner_c.wav',
    ],
  },
  set_win: {
    label: 'Jingle Thắng Set',
    mode: 'random', active: 0, volume: 0.95, rate: 1.0,
    files: [
      'audio/pack/jingle_set_win_a.wav',
      'audio/pack/jingle_set_win_b.wav',
      'audio/pack/jingle_set_win_c.wav',
    ],
  },
  victory: {
    label: 'Jingle Chiến Thắng (Victory)',
    mode: 'random', active: 0, volume: 1.0, rate: 1.0,
    files: [
      'audio/pack/jingle_victory_a.wav',
      'audio/pack/jingle_victory_b.wav',
      'audio/pack/jingle_victory_c.wav',
    ],
  },
  defeat: {
    label: 'Jingle Thất Bại (Defeat)',
    mode: 'random', active: 0, volume: 0.95, rate: 1.0,
    files: [
      'audio/pack/jingle_defeat_a.wav',
      'audio/pack/jingle_defeat_b.wav',
      'audio/pack/jingle_defeat_c.wav',
    ],
  },
  ui_click: {
    label: 'UI Click (Chọn tướng / Sân / Nút)',
    mode: 'random', active: 0, volume: 0.72, rate: 1.0,
    files: [
      'audio/pack/sfx_ui_click_a.wav',
      'audio/pack/sfx_ui_click_b.wav',
      'audio/pack/sfx_ui_click_c.wav',
    ],
  },
}
