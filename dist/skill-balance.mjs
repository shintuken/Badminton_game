// SHUTTLE LEGENDS • Balance sheet V3.5
// Chỉ cần sửa số, lưu file và tải lại game. Thời gian: giây; nộ: điểm trên 100.
// Hệ số 1.35 = +35%; 0.75 = còn 75% tốc độ; 0..1 = tỷ lệ.
// V4.10.4: global rally pacing. Dash speed/distance stays unchanged.
export const RALLY_PACE = Object.freeze({ runSpeed:1.06, smashFlightSpeed:.90 })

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
export const ULT_BALANCE={
  frostTime:lyra.ultimateTime,frostSpeed:lyra.ultimateSpeed,kaelSpeed:kael.ultimateSpeed,kaelRefund:kael.refundRage,
  zephyrTurn:zephyr.ultimateTurnAt,zephyrAngle:zephyr.ultimateAngle,zephyrSpeed:zephyr.ultimateSecondSpeed,
  titanTime:titan.ultimateTime,titanReach:titan.ultimateReach,titanSpeed:titan.ultimateSpeed,titanCounter:titan.counterSpeed,
}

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
export const J_BALANCE = Object.freeze({
  dropLimit: .25, netRange: 2.2,
  tapDepth: .98, dropDepth: 1.4, midDepth: 3.8, fullDepth: 6.75,
})
