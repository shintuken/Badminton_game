// SHUTTLE LEGENDS • Balance sheet V3.3c
// Chỉ cần sửa số, lưu file và tải lại game. Thời gian: giây; nộ: điểm trên 100.
// Hệ số 1.35 = +35%; 0.75 = còn 75% tốc độ; 0..1 = tỷ lệ.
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
