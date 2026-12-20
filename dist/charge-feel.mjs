// V4.9.2: presentation only; engine input/flight unchanged.
import {CHARGE_MAX} from './engine.mjs'
export const ATTACK_KEYS=['KeyJ','KeyK','KeyL']
export const ATTACK_ARC_DEGREES=150
export function attackCharge(p,phase='rally'){
 const c=p?.chargeInput
 return phase==='rally'&&c?.held&&[4,5].includes(c.key)?Math.max(0,Math.min(1,c.age/CHARGE_MAX)):null
}
export function idleChargeStance(p,phase='rally'){
 return attackCharge(p,phase)!==null || phase==='rally'&&!!p?.pending
}
export function chargeGlow(p,phase,time,soft=false){
 const power=attackCharge(p,phase)
 if(power===null)return 0
 const pulse=power===1?(soft ? .28 : .34+.13*Math.sin(time*Math.PI*4)):0
 return power*.13+pulse
}
