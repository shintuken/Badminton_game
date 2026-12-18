// SHUTTLE LEGENDS • Voice Sheet (Bảng quản lý & tinh chỉnh Voiceline 5 tướng)
// Sửa các quy tắc trong VOICE_RULES hoặc đường dẫn/âm lượng trong VOICE_SHEET rồi F5 để test ngay,
// hoặc bấm nút "Voice Sheet" ngay trên thanh tiêu đề trong game để nghe thử & thay file trực tiếp.

export const VOICE_HEROES = ['lyra', 'kael', 'zephyr', 'titan', 'volt']

export const VOICE_LABELS = {
  select: 'Chọn tướng (Lobby)',
  start: 'Bắt đầu Round 1',
  smash: 'Đập cầu (Smash)',
  ult: 'Tuyệt kỹ (Ultimate)',
  score: 'Ghi điểm thường',
  win: 'Chiến thắng (Set / Trận)',
  lose: 'Thất bại (Thua Set / Trận)',
}

export const VOICE_PRIORITIES = {
  select: 2,
  smash: 1,
  score: 2,
  start: 3,
  ult: 4,
  win: 5,
  lose: 5,
}

export const VOICE_RULES = {
  enabled: true,           // Bật/tắt toàn bộ voiceline
  masterVolume: 1.0,       // Âm lượng tổng của voiceline (nhân với Hiệu ứng âm thanh)
  bgmDucking: 0.58,        // Hạ nhạc nền xuống 58% trong lúc nhân vật đang nói
  fadeOutMs: 130,          // Thời gian fade-out êm (ms) khi bị ngắt bởi câu ưu tiên cao hơn hoặc bấm Skip
  smashCooldown: 2.5,      // Giãn cách tối thiểu (giây) giữa 2 câu smash
  scoreCooldown: 5.5,      // Giãn cách tối thiểu (giây) giữa 2 câu ghi điểm
  scoreChance: 0.55,       // Tỉ lệ phát câu ghi điểm thường (0..1); chuỗi >= 2 điểm luôn ưu tiên phát nếu hết cooldown
  playLoseOnCpuWin: true,  // Ở chế độ Đấu máy: nếu P1 thua thì phát câu lose của P1 (tránh 2 bên nói đè)
}

function heroBank(id) {
  const p = 'audio/voice/voice_' + id + '_'
  return {
    select: { enabled: true, mode: 'fixed',  active: 0, volume: 0.95, rate: 1.0, files: [p + 'select.wav'] },
    start:  { enabled: true, mode: 'fixed',  active: 0, volume: 0.95, rate: 1.0, files: [p + 'start.wav'] },
    smash:  { enabled: true, mode: 'random', active: 0, volume: 0.92, rate: 1.0, files: [p + 'smash.wav', p + 'smash_alt.wav'] },
    ult:    { enabled: true, mode: 'random', active: 0, volume: 1.05, rate: 1.0, files: [p + 'ult.wav', p + 'ult_alt.wav'] },
    score:  { enabled: true, mode: 'fixed',  active: 0, volume: 0.95, rate: 1.0, files: [p + 'score.wav'] },
    win:    { enabled: true, mode: 'fixed',  active: 0, volume: 1.05, rate: 1.0, files: [p + 'win.wav'] },
    lose:   { enabled: true, mode: 'fixed',  active: 0, volume: 1.0,  rate: 1.0, files: [p + 'lose.wav'] },
  }
}

export const VOICE_SHEET = Object.fromEntries(VOICE_HEROES.map(id => [id, heroBank(id)]))
