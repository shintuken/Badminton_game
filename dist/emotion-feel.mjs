// Presentation-only choreography; never mutates Match, its score, timing, or hitboxes.
import {TARGET} from './engine.mjs'
import {FLOW_BALANCE} from './skill-balance.mjs'
const clamp=x=>Math.max(0,Math.min(1,x))
const ease=x=>{x=clamp(x);return x*x*(3-2*x)}
const pulse=(x,at,width)=>Math.max(0,1-Math.abs(x-at)/width)
const beat=(x,at,width)=>ease(pulse(x,at,width))
const POINT=1.25
const wins=[['clap','cheer'],['cheer','clap'],['dance_05','jump','cheer'],['cheer','clap'],['dance_05','sing_03','cheer']]
const losses=[['defeat_02','cry'],['complain_02','defeat_03'],['defeat_03','complain_01'],['defeat_02','cry'],['complain_02','defeat_03']]
export const EMOTION_NAMES=['Băng hoa','Hỏa quyền','Vũ điệu gió','Địa chấn','Lôi tinh']
export function emotionState(match,flow,replay,slot){
 if(!match||replay||match.mode==='training')return null
 if(['celebration','result'].includes(flow.stage)){
  const duration=FLOW_BALANCE.celebrationDuration
  return {kind:flow.winner===slot?'win':'loss',tier:'set',age:Math.min(duration,Math.max(0,flow.time)),duration}
 }
 if(flow.stage==='live'&&match.phase==='point'){
  return {kind:match.server===slot?'win':'loss',tier:'point',age:Math.max(0,Math.min(POINT,POINT-(Number.isFinite(match.wait)?match.wait:POINT))),duration:POINT}
 }
 if(flow.stage==='live'&&['serve','rally'].includes(match.phase)&&match.p.some(p=>p.score===TARGET-1))return {kind:'tension',age:match.time,duration:1,tier:'live'}
 return null
}
export function emotionClip(names,id,kind,tier){
 if(kind==='win'&&id===4&&tier!=='point'&&names.includes('Win_Set_Volt'))return 'Win_Set_Volt'
 const prefs=(kind==='win'?wins:losses)[id]||wins[0]
 return prefs.find(n=>names.includes(n))||names.find(n=>/idle|wait/i.test(n))
}
export function emotionPose(id,state){
 if(!state||state.kind==='tension')return {weight:0,hop:0,yaw:0,pitch:0,roll:0,energy:0,arm:0,head:0}
 const t=clamp(state.age/state.duration),point=state.tier==='point'
 const weight=ease(t/.13)*(1-ease((t-.82)/.18))
 const power=point?.68:1
 if(state.kind==='loss'){
  const bow=[.16,.12,.22,.13,.10][id],roll=[-.07,.12,-.1,.045,.13][id]
  return {weight,hop:0,yaw:0,pitch:bow*weight,roll:roll*weight,energy:0,arm:.25*weight,head:.20*weight}
 }
 const b=beat(t,.37,.23),b2=beat(t,.64,.18)
 const e=weight*power
 const shape=[
  {hop:.075*b,yaw:.44*Math.sin(t*Math.PI*2),pitch:-.08*b,roll:-.10*b,arm:-.68*b,head:-.13*b,energy:b+.5*b2},
  {hop:.19*b,yaw:-.23*b,pitch:-.15*b,roll:.10*b,arm:-.91*b,head:-.10*b,energy:b},
  {hop:.32*b,yaw:point?1.25*b:Math.PI*2*ease((t-.15)/.54),pitch:-.05*b,roll:.14*b,arm:-.48*b,head:-.05*b,energy:Math.max(b,b2)},
  {hop:.12*b2,yaw:.12*b,pitch:.10*(b-b2),roll:.05*b,arm:-.43*(b+b2),head:.08*b,energy:Math.max(b*.65,b2)},
  {hop:.16*b,yaw:-.5*Math.sin(t*Math.PI*2),pitch:-.04*b,roll:-.18*b,arm:-.61*b,head:-.16*b,energy:Math.max(b,b2)}
 ][id]||{}
 return {...shape,weight,hop:(shape.hop||0)*power,yaw:(shape.yaw||0)*power,pitch:(shape.pitch||0)*e,roll:(shape.roll||0)*e,arm:(shape.arm||0)*e,head:(shape.head||0)*e,energy:clamp((shape.energy||0)*power)}
}
