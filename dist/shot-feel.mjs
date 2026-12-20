import {VFX_BALANCE,SMASH_FEEL} from './skill-balance.mjs'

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
