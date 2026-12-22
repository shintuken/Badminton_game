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
  chainCosts: [0, 0, 0], regenDelay: 0.8, chainResetSec: 2.6, minStaminaToSmash: 0,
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
    ultimateSpeed: 1.35, ultimateSpeedAfterCraters: 1.15, refundRage: 40,
    craterRadius: .75, craterLimit: 3, craterCharge: .999,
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
export const CHARGE_DEFAULTS={maxSeconds:.5,smashMaxSeconds:0,moveSlow:.35,smashSpeedBonus:.35,clearSpeedBonus:.10};
export const CHARGE_FIELDS={
 maxSeconds:['J · Phông / Bỏ nhỏ (giây)',.2,3,.05],
 smashMaxSeconds:['K · Smash (0 = đập max tức thì)',0,3,.05],
 moveSlow:['Giảm tốc di chuyển khi đầy (0–1)',0,.65,.01],
 smashSpeedBonus:['Thưởng tốc độ Smash/Drive khi đầy (0–1)',0,1,.01],
 clearSpeedBonus:['Thưởng tốc độ Phông khi đầy (0–1)',0,.5,.01],
};

// V4.9.1: prototype only. Seconds, court units and ratios; main game unchanged.
export const LAB_BALANCE = {
  nearNetRange: 2.5, deepSmashDepth: 4.0, nearNetMinFlight: 1.02,
  nearNetUltimateMinFlight: .86,
  netRange: 2.2, netChargeLimit: .25,
  lungeExtraReach: .30, lungeMaxHeight: 1.35, lungeRecovery: .32,
  diveWindow: .28, diveExtraReach: .82, diveMinHeight: .10,
  diveMaxHeight: 1.45, diveMinAlignment: .35,
  diveRecovery: .64, diveAnimation: .64, diveStamina: 8,
  dropHitStop: .018, clearHitStop: .030, smashHitStop: .065, ultimateHitStop: .085
};
// Editable test parameters, validated in engine and UI.
export const LAB_FIELDS = {
  nearNetRange:['Vùng sát lưới',.5,3.5,.1],
  deepSmashDepth:['Vùng cuối sân',2.5,6,.1],
  nearNetMinFlight:['Smash sát lưới (s)',.65,1.6,.01],
  nearNetUltimateMinFlight:['Ulti smash sát lưới (s)',.45,1.3,.01],
  netRange:['Vùng bỏ nhỏ',.65,3.5,.05],
  netChargeLimit:['Lực tối đa bỏ nhỏ',0,.6,.01],
  lungeExtraReach:['Lunge: tầm cộng',0,.65,.01],
  lungeMaxHeight:['Lunge: độ cao tối đa',.3,1.8,.05],
  lungeRecovery:['Lunge: hồi phục (s)',.15,.65,.01],
  diveWindow:['Dive: cửa sổ (s)',.12,.5,.01],
  diveExtraReach:['Dive: tầm cộng',.3,1.5,.02],
  diveMinHeight:['Dive: độ cao tối thiểu',.08,.5,.01],
  diveMaxHeight:['Dive: độ cao tối đa',.6,2,.05],
  diveMinAlignment:['Dive: đúng hướng',0,1,.05],
  diveRecovery:['Dive: hồi phục (s)',.25,1,.01],
  diveAnimation:['Dive: pose prototype (s)',.25,1,.01],
  diveStamina:['Dive: thể lực',0,25,1],
  dropHitStop:['Bỏ nhỏ: hit-stop (s)',0,.08,.001],
  clearHitStop:['Phông: hit-stop (s)',0,.1,.001],
  smashHitStop:['Smash: hit-stop (s)',0,.15,.005],
  ultimateHitStop:['Ulti: hit-stop (s)',0,.2,.005]
};

// Cosmetic only; no shuttle physics or input window adjustments.
export const SHOT_FEEL={
 serve:{color:0xffe8aa,trail:8,tail:.065,alpha:.42,particles:7,force:1.5,noise:[.075,2200,.19],tone:[680,.13,'sine',280]},
 clear:{color:0xc9efff,trail:16,tail:.072,alpha:.36,particles:8,force:1.7,noise:[.12,2700,.17],tone:[820,.19,'sine',310]},
 drop:{color:0xa8ffd6,trail:5,tail:.045,alpha:.30,particles:4,force:.6,noise:[.035,4200,.10],tone:[1050,.065,'sine',620]},
 net:{color:0xa8ffd6,trail:3,tail:.036,alpha:.28,particles:3,force:.5,noise:[.032,4500,.085],tone:[1150,.055,'sine',720]},
 drive:{color:0xffefb0,trail:9,tail:.078,alpha:.48,particles:9,force:2.4,noise:[.07,2100,.24],tone:[540,.10,'triangle',170]},
 smash:{color:0xffa24a,trail:15,tail:.105,alpha:.53,particles:20,force:4.2,noise:[.13,1150,.42],tone:[225,.16,'triangle',55]},
 ultimate:{color:0xffedcd,trail:24,tail:.19,alpha:.68,particles:32,force:6,noise:[.16,850,.48],tone:[160,.23,'triangle',65]},
}

export const GD_CONFIG = Object.freeze({
  RALLY_PACE, FLOW_BALANCE, DASH_BALANCE, DASH_FEEL, SMASH_STAMINA_BALANCE,
  VFX_BALANCE, SKILL_BALANCE, HERO_BALANCE, RAGE_BALANCE, ULT_BALANCE,
  SMASH_FEEL, CONTACT_FEEL, MOVEMENT_FEEL, DEFENSE_FEEL, J_BALANCE,
  CHARGE_DEFAULTS, CHARGE_FIELDS, LAB_BALANCE, LAB_FIELDS, SHOT_FEEL,
})

const storageKey = 'sl_gd_config_v413'
export function getGdConfigSnapshot() {
  return JSON.parse(JSON.stringify(GD_CONFIG))
}
const defaults = getGdConfigSnapshot()

// Walk only declared fields and keep references held by existing consumers.
function merge(target, overrides) {
  for (const key of Object.keys(target)) {
    const value = overrides?.[key]
    if (typeof target[key] === 'number' && Number.isFinite(value)) {
      target[key] = value
    } else if (target[key] && typeof target[key] === 'object' && value && typeof value === 'object') {
      merge(target[key], value)
    }
  }
}

function update(overrides) {
  merge(GD_CONFIG, overrides)
  for (const [index, cost] of SMASH_STAMINA_BALANCE.chainCosts.entries()) {
    SMASH_STAMINA_BALANCE.chainCosts[index] = Math.max(0, Math.min(100, cost))
  }
  SMASH_STAMINA_BALANCE.minStaminaToSmash = Math.max(0, Math.min(100, SMASH_STAMINA_BALANCE.minStaminaToSmash))
  SMASH_STAMINA_BALANCE.regenDelay = Math.max(0, SMASH_STAMINA_BALANCE.regenDelay)
  SMASH_STAMINA_BALANCE.chainResetSec = Math.max(0, SMASH_STAMINA_BALANCE.chainResetSec)
}

export function applyGdOverrides(overrides) {
  update(overrides)
  const snapshot = getGdConfigSnapshot()
  try { if (typeof window !== 'undefined') window.localStorage.setItem(storageKey, JSON.stringify(snapshot)) } catch {}
  return snapshot
}

export function resetGdOverrides() {
  update(defaults)
  try { if (typeof window !== 'undefined') window.localStorage.removeItem(storageKey) } catch {}
  return getGdConfigSnapshot()
}

let offlineConfig
export function useOnlineGdDefaults(online) {
  if (online && !offlineConfig) {
    offlineConfig = getGdConfigSnapshot()
    update(defaults)
  } else if (!online && offlineConfig) {
    update(offlineConfig)
    offlineConfig = undefined
  }
}

try {
  if (typeof window !== 'undefined' && globalThis.document?.documentElement?.dataset.release !== 'product') update(JSON.parse(window.localStorage.getItem(storageKey)))
} catch {}


