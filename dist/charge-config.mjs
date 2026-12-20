// Shared configurable charge tuning. Online always uses these defaults.
export const CHARGE_DEFAULTS=Object.freeze({maxSeconds:1.5,moveSlow:.35,smashSpeedBonus:.35,clearSpeedBonus:.10});
export const CHARGE_FIELDS=Object.freeze({
 maxSeconds:['Thời gian tích đầy (giây)',.25,3,.05],
 moveSlow:['Giảm tốc di chuyển khi đầy (0–1)',0,.65,.01],
 smashSpeedBonus:['Thưởng tốc độ Smash/Drive khi đầy (0–1)',0,1,.01],
 clearSpeedBonus:['Thưởng tốc độ Phông khi đầy (0–1)',0,.5,.01],
});
export function chargeProfile(overrides={}){
 return Object.fromEntries(Object.entries(CHARGE_DEFAULTS).map(([k,def])=>{
  const [,min,max]=CHARGE_FIELDS[k],v=overrides?.[k];return [k,Number.isFinite(v)?Math.min(max,Math.max(min,v)):def];
 }));
}
export function chargeFraction(input){return input?Math.max(0,Math.min(1,input.age/(input.max||CHARGE_DEFAULTS.maxSeconds))):0}
