import {CHARGE_DEFAULTS, CHARGE_FIELDS} from './gd-config.mjs'
export {CHARGE_DEFAULTS, CHARGE_FIELDS} from './gd-config.mjs'

export function chargeProfile(overrides={}){
 return Object.fromEntries(Object.entries(CHARGE_DEFAULTS).map(([k,def])=>{
  const [,min,max]=CHARGE_FIELDS[k],v=overrides?.[k];return [k,Number.isFinite(v)?Math.min(max,Math.max(min,v)):def];
 }));
}
export function chargeMaxFor(key,config=CHARGE_DEFAULTS){return key===5?(config.smashMaxSeconds??CHARGE_DEFAULTS.smashMaxSeconds):(config.maxSeconds??CHARGE_DEFAULTS.maxSeconds)}
export function chargeFraction(input){return input?Math.max(0,Math.min(1,input.age/(input.max||chargeMaxFor(input.key)))):0}
