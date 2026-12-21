# Cấu hình cân bằng

## AV-DIVE · 21/12/2026 — Cập nhật theo V3

Nguồn: [PC Staging `f694167`](https://github.com/shintuken/Badminton_game/blob/f694167254690dbf826916d3123c4b4a48750e38/HOTFIX-AUDIO-VIEWPORT-CHANGELOG.md) · [Mobile Staging `15f4c33`](https://github.com/shintuken/Badminton_game/blob/15f4c3347ae006c3b1c70a4831d291cf4849c501/HOTFIX-AUDIO-VIEWPORT-CHANGELOG.md) · [Agent 02](../reports/V3-DRY/02_UPDATE_LOGIC.md). SHA theo xác minh PM ở lượt triển khai trước; lượt V3-DRY không truy vấn lại GitHub/Render hoặc test thiết bị.

Không sửa config cân bằng, thông số charge, engine.mjs hay rescue-engine.mjs trong AV-DIVE. Thay lớp được chọn tại game.mjs giúp Online non-tutorial dùng RescueMatch; Online vẫn dùng GD/charge default, không nhận mọi tùy chỉnh Offline. Test local/mock xác minh đường rescue và charge (70/70), chưa xác nhận parity thiết bị/mạng. Các thông số V2 là nguồn lịch sử, cần đối chiếu lại nếu đổi SHA hoặc mở task balance.

---

## Lịch sử V2 — DOC-001 / LOG review

Các mục sau giữ nguyên kết quả audit baseline cũ; nếu khác phần AV-DIVE phía trên, dùng đúng SHA khi đối chiếu, không coi lịch sử là mô tả bản Staging mới.

**DOC-001 · Agent 05 · 21/12/2026**  
[develop · c0bc370b47](https://github.com/shintuken/Badminton_game/tree/c0bc370b477e16810579e2792357382e8ff83c80/) · Đọc mã tĩnh. Chưa chạy game hoặc kiểm thử thiết bị.

## Nguồn và thứ tự áp dụng

gd-config.mjs giữ giá trị gốc. skill-balance.mjs tái xuất các nhóm. Một số thông số được đọc từ localStorage nên hai trình duyệt có thể cho kết quả khác nhau. Khi vào Online, useOnlineGdDefaults lưu bản offline rồi áp mặc định. Khi thoát, hàm khôi phục bản đã lưu. Với chargeProfile, giá trị hữu hạn được giới hạn theo CHARGE_FIELDS, còn dữ liệu không hợp lệ dùng mặc định.

| Nhóm | Giá trị mặc định | Cách đọc |
|---|---|---|
| Nhịp trận | runSpeed 1,06 và smashFlightSpeed 0,90 | Hệ số, không phải số giây |
| Dash | 1 lượt, hồi 2,5 giây, kéo dài 0,12 giây, tốc độ ×2,2 | Tách số lượt khỏi số bóng mờ |
| Thể lực smash | Chuỗi 18 / 24 / 30, chờ hồi 0,8 giây, reset chuỗi 2,6 giây | Tối thiểu 10 mới đủ điều kiện đập |
| Tích lực | J 0,75 giây, K 0,9 giây | moveSlow 0,35, smashSpeedBonus 0,35, clearSpeedBonus 0,10 |
| Sân | 1,35 / 1,45 / 1,5 | Các hệ số chiều rộng được khai báo |
| Nộ | Cơ bản 5, Perfect 10, smash 8, đỡ smash 12, mất điểm 10 | Mức chặn 0–100. Không cộng cơ học mọi mục |

## Hồ sơ AI trong engine

Các trường quyết định xu hướng chọn hành động. Tần suất quan sát được còn phụ thuộc vị trí, thể lực và tình huống.

```js
 easy:{reaction:.52,late:.26,error:1.45,speed:.58,hit:.72,smash:.12,drop:0,cross:0,charge:.12,dash:0,ultimate:.12},
 normal:{reaction:.25,late:.12,error:.8,speed:.95,hit:.52,smash:.48,drop:.06,cross:0,charge:.48,dash:.25,ultimate:.55},
 hard:{reaction:.11,late:.06,error:.36,speed:1.08,hit:.38,smash:.78,drop:.42,cross:.88,charge:.92,dash:.62,ultimate:.95}
```

## Trích cấu hình gốc tại SHA kiểm kê

Dùng để đối chiếu khi thay đổi. Nếu chuyển SHA, đọc lại nguồn trước khi áp dụng.

```js
// SHUTTLE LEGENDS • GD Master V4.11
// Thời gian: giây; nộ: điểm trên 100.
// Hệ số 1.35 = +35%; 0.75 = còn 75% tốc độ; 0..1 = tỷ lệ.
// V4.10.4: global rally pacing. Dash speed/distance stays unchanged.
export const RALLY_PACE = { runSpeed:1.06, smashFlightSpeed:.90 }

export const FLOW_BALANCE = {
  loadingDuration: 2.0, // Thời gian tối đa của màn hình giới thiệu hai tướng.
  roundBannerTime: 1.5, // Thời gian hiện ROUND <N>.
  startBannerTime: 0.8, // Thời gian hiện START!.
  celebrationDuration: 4.0, // Thời gian ăn mừng sau ván hoặc trận. Nhấn Space để qua nhanh.
}

export const DASH_BALANCE = {
  maxCharges: 1, // Số lượt lướt tối đa có thể tích trữ.
  cooldown: 2.5, // Thời gian hồi một lượt lướt.
  duration: 0.12, // Thời gian lướt khi nhấn Shift.
  speedMultiplier: 2.2, // Hệ số tốc độ khi lướt. Quãng đường còn khoảng một nửa so với trước.
}

export const SMASH_STAMINA_BALANCE = {
  chainCosts: [18, 24, 30], regenDelay: 0.8, chainResetSec: 2.6, minStaminaToSmash: 10,
}

// V4.2: chỉ thay đổi cảm giác thị giác của lướt, không đổi engine.
export const DASH_FEEL = {
  color: 0x8beaff,
  stretch: .19, squash: .14, lean: .22, // biến dạng nhẹ chibi; radian
  brakeSquash: .13, brakeStretch: .10, recoverTime: .16,
  flashTime: .07, flashOpacity: .43,
  ringTime: .24, ghostCount: 3, ghostTime: .18, ghostOpacity: .30,
  dustCount: 7, dustTime: .24, slashTime: .15,
}
export const VFX_BALANCE = {
  hitStopLight: 0.025, // Thời gian dừng hình khi đánh thường.
  hitStopCharge: 0.042, // Thời gian dừng hình khi đánh tích lực hoặc Perfect thường.
  hitStopStrong: 0.072, // Thời gian dừng hình khi Smash, Ultimate hoặc phản công.
  hitStopPerfect: 0.095, // Thời gian dừng hình khi đòn mạnh đạt Perfect.
  shakeSmash: 0.22, // Cường độ rung ban đầu của đòn mạnh.
  shakePerfect: 0.30, // Cường độ rung ban đầu của đòn mạnh Perfect.
  shakeCharge: 0.10, // Cường độ rung ban đầu của cú tạt hoặc phông tích lực.
  smashTrailSpan: 0.56, // Số giây quỹ đạo phía sau cầu được dùng để vẽ vệt sáng dài.
}

export const SKILL_BALANCE = {
  lyra: {
    stats: [6,5,9,8,8], // tốc độ, lực, chính xác, thủ, nộ
    reachOffset: -.006, cooldown: 9,
    dropSlowTime: 1.4, perfectSlowTime: 2, slowSpeed: .72,
    streakEvery: 3, streakRage: 8,
    ultimateTime: 2.5, ultimateSpeed: .75,
    ultimateFlightMin: .95, ultimateFlightMax: 1.05,
  },
  kael: {
    stats: [5,10,7,6,8], reachOffset: .01, cooldown: 8,
    smashDuration: .88, perfectRage: 10, chargeTrigger: .7,
    buffTime: 5, buffDuration: .85,
    ultimateSpeed: 1.35, refundRage: 40,
    craterRadius: .75, craterLimit: 2, craterCharge: .999,
  },
  zephyr: {
    stats: [8,5,8,7,6], reachOffset: -.02, cooldown: 7,
    perfectRadiusRatio: .78, dashRefund: .7, activeDashTime: .36,
    ultimateTurnAt: .55, ultimateAngle: 30, ultimateSecondSpeed: .85,
  },
  titan: {
    stats: [4,8,7,10,7], reachOffset: -.05, cooldown: 12,
    slowResistanceSpeed: .9, smashReturnRage: 8, guardTime: 4, guardReach: .32,
    ultimateTime: 6, ultimateReach: 1.35, ultimateSpeed: 1.15, counterSpeed: 1.25,
  },
  volt: {
    stats: [8,6,10,5,7], reachOffset: .045, cooldown: 8,
    wideAim: 4.02, changeShotRage: 6, buffTime: 5, curve: 1,
    ultimateCurve: 1.7, decoyMinOffset: 2.6, decoyRandomOffset: 1,
    decoyArc: .13, decoyCurve: -.35, decoyUntil: .76,
    aiRevealAt: .42, aiFooled: {easy:.55, normal:.35, hard:.18},
    decoyOpacity: .18, decoyScale: .94, decoyLightningOpacity: .72,
    decoyLandingOpacity: .32,
  },
}
export const RAGE_BALANCE = {base:5, perfect:10, smash:8, returnSmash:12, lostPoint:10, baseMultiplier:.85, statMultiplier:.02}
export const HERO_BALANCE=Object.values(SKILL_BALANCE)
const {lyra,kael,zephyr,titan}=SKILL_BALANCE
const ultimateFields = {
  frostTime:[lyra,'ultimateTime'], frostSpeed:[lyra,'ultimateSpeed'],
  kaelSpeed:[kael,'ultimateSpeed'], kaelRefund:[kael,'refundRage'],
  zephyrTurn:[zephyr,'ultimateTurnAt'], zephyrAngle:[zephyr,'ultimateAngle'], zephyrSpeed:[zephyr,'ultimateSecondSpeed'],
  titanTime:[titan,'ultimateTime'], titanReach:[titan,'ultimateReach'],
  titanSpeed:[titan,'ultimateSpeed'], titanCounter:[titan,'counterSpeed'],
}
export const ULT_BALANCE = Object.defineProperties({}, Object.fromEntries(
  Object.entries(ultimateFields).map(([key,[hero,field]])=>[key,{
    enumerable:true,
    get:()=>hero[field],
    set:value=>{hero[field]=value},
  }]),
))

// V4.3 – chỉ trình diễn, không tham gia tính quỹ đạo hay phạm vi đỡ cầu.
export const SMASH_FEEL = {
 normal:  {freeze:.040, shake:.22, span:.26, beam:.54, radius:.26, sparks:4,  audio:.65},
 max:     {freeze:.070, shake:.26, span:.36, beam:.76, radius:.35, sparks:6,  audio:.85},
 perfect: {freeze:.095, shake:.30, span:.46, beam:.90, radius:.43, sparks:8, audio:1},
 ultimate:{freeze:.110, shake:.30, span:.56, beam:1.2, radius:.62, sparks:14, audio:1.1},
 maxCharge:.95, windStart:.25, windEnd:.45, contactPose:.57, followPose:.67, recoverTime:.34,
 ribbonTime:.14, burstTime:.23,
}

// V4.4: presentation of individual strokes, independent from engine physics.
export const CONTACT_FEEL = {
 shuttleScale:1.02, serveScale:.52, serveReveal:.085, decoyScale:.94, floorTime:.26,
 clear:{span:.43,beam:.53,core:.50,glow:.20,arc:1.12,follow:1.13,wrist:.24,breath:.25},
 drive:{span:.19,beam:.58,core:.68,glow:.23,arc:.78,follow:.70,wrist:.42,breath:0},
 drop:{span:.10,beam:0,core:0,glow:0,arc:.55,follow:.35,wrist:.64,breath:0},
 net:{span:.075,beam:0,core:0,glow:0,arc:.42,follow:.26,wrist:.74,breath:0},
 serve:{span:.16,beam:0,core:0,glow:0,arc:.80,follow:.80,wrist:.30,breath:0},
}

// V4.5: visual only; no effects on input, match movement or contact windows.
export const MOVEMENT_FEEL = {
 referenceSpeed:6.0,walkCycle:1.02,runCycle:1.55,teleport:1.1,
 turnDot:.64,startLean:.12,travelLean:.08,turnLean:.14,
 brakeDrop:.065,chargeDrop:.07,hipSway:.045,
 plantMax:.14,plantTime:.13,dustCooldown:.22,
}

// V4.6: emergency-return visuals only. Thresholds never drive Match.quality/reach.
export const DEFENSE_FEEL={
 lowHeight:1.05,netDepth:2.05,wideRatio:.62,backDepth:.28,backhandOffset:.26,
 recover:.34,maxCrouch:.20,maxLean:.40,
 profiles:{
  low:{drop:.19,pitch:.38,roll:.10,leg:.62,arm:.78},
  forehand:{drop:.10,pitch:.13,roll:.34,leg:.53,arm:.86},
  backhand:{drop:.10,pitch:.15,roll:.29,leg:.47,arm:.84},
  rear:{drop:.055,pitch:-.23,roll:.14,leg:.33,arm:.78},
  block:{drop:.11,pitch:.15,roll:.07,leg:.34,arm:.65},
 },
}


// V4.10.2: depth in court units from net. J charge is 0..1, full at 0.8s.
export const J_BALANCE = {
  dropLimit: .25, netRange: 2.2,
  tapDepth: .98, dropDepth: 1.4, midDepth: 3.8, fullDepth: 6.75,
}

// Shared configurable charge tuning. Online always uses these defaults.
```

## Đối chiếu tại commit

[dist/gd-config.mjs · L1-148](https://github.com/shintuken/Badminton_game/blob/c0bc370b477e16810579e2792357382e8ff83c80/dist/gd-config.mjs#L1-L148) · [dist/skill-balance.mjs](https://github.com/shintuken/Badminton_game/blob/c0bc370b477e16810579e2792357382e8ff83c80/dist/skill-balance.mjs) · [dist/engine.mjs · L4-17](https://github.com/shintuken/Badminton_game/blob/c0bc370b477e16810579e2792357382e8ff83c80/dist/engine.mjs#L4-L17) · [dist/charge-config.mjs](https://github.com/shintuken/Badminton_game/blob/c0bc370b477e16810579e2792357382e8ff83c80/dist/charge-config.mjs) · [dist/charge-sheet.mjs](https://github.com/shintuken/Badminton_game/blob/c0bc370b477e16810579e2792357382e8ff83c80/dist/charge-sheet.mjs) · [dist/game.mjs · L1258](https://github.com/shintuken/Badminton_game/blob/c0bc370b477e16810579e2792357382e8ff83c80/dist/game.mjs#L1258)

## Kiểm tra tiếp theo

So thời gian hồi thực tế với cấu hình đang được tải. Xem [bộ ca kiểm thử](QA_CHECKLIST.md) và [sai lệch](../handoff/KNOWN_ISSUES.md).
