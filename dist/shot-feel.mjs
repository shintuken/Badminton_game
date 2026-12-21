import {SHOT_FEEL, VFX_BALANCE, SMASH_FEEL} from './gd-config.mjs'
export {SHOT_FEEL} from './gd-config.mjs'

export function shotFeel(type,charge=0,perfect=false){const a=SHOT_FEEL[type]||SHOT_FEEL.clear;return {...a,impact:Math.min(1,Math.max(0,charge))*(perfect?1:.75)}}

export function smashProfile(type,charge=0,perfect=false,ultimate=false){
 const tier=ultimate||type==='ultimate'?'ultimate':type!=='smash'?null:perfect?'perfect':charge>=SMASH_FEEL.maxCharge?'max':'normal'
 return tier?{tier,...SMASH_FEEL[tier]}:null
}
export function smashMotion(age,charge=0,windup=false){
 const t=Math.min(1,Math.max(0,windup?charge:age/SMASH_FEEL.recoverTime))
 const ease=t*t*(3-2*t)
 return windup
  ?{progress:SMASH_FEEL.windStart+(SMASH_FEEL.windEnd-SMASH_FEEL.windStart)*ease,crouch:.035+.065*ease,twist:-.22-.20*ease}
  :{progress:SMASH_FEEL.contactPose+(SMASH_FEEL.followPose-SMASH_FEEL.contactPose)*ease,crouch:.045*ease*(1-ease),twist:.28*Math.sin(Math.PI*t)}
}

export function strokeImpact(type,charge=0,perfect=false,ultimate=false,counter=false){
 const strong=type==='smash'||type==='ultimate'||ultimate||counter
 const smash=smashProfile(type,charge,perfect,ultimate)
 if(smash)return {strong:true,freeze:smash.freeze,shake:smash.shake}
 const charged=charge>=.45
 const freeze=type==='serve'?0:strong
  ?(perfect?VFX_BALANCE.hitStopPerfect:VFX_BALANCE.hitStopStrong)
  :(charged||perfect?VFX_BALANCE.hitStopCharge:VFX_BALANCE.hitStopLight)
 const shake=strong?(perfect?VFX_BALANCE.shakePerfect:VFX_BALANCE.shakeSmash):0
 return {strong,freeze,shake}
}
