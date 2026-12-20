// V4.9.1: prototype only. Seconds, court units and ratios; main game unchanged.
export const LAB_BALANCE = Object.freeze({
  nearNetRange: 2.5, deepSmashDepth: 4.0, nearNetMinFlight: 1.02,
  nearNetUltimateMinFlight: .86,
  netRange: 2.2, netChargeLimit: .25,
  lungeExtraReach: .30, lungeMaxHeight: 1.35, lungeRecovery: .32,
  diveWindow: .28, diveExtraReach: .82, diveMinHeight: .10,
  diveMaxHeight: 1.45, diveMinAlignment: .35,
  diveRecovery: .64, diveAnimation: .64, diveStamina: 8,
  dropHitStop: .018, clearHitStop: .030, smashHitStop: .065, ultimateHitStop: .085
});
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
export function labProfile(overrides={}){
 return Object.fromEntries(Object.entries(LAB_BALANCE).map(([key,def])=>{
  const [,lo,hi]=LAB_FIELDS[key],v=overrides?.[key];
  return [key,Number.isFinite(v)?Math.max(lo,Math.min(hi,v)):def];
 }));
}
