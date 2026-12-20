import {idleChargeStance} from './charge-feel.mjs'
// Presentation-only timing. Nothing here modifies the trajectory or score.
export const CUT_DURATION = .68
export function cinemaStateValid(c){return !!c&&[0,1].includes(c.i)&&Number.isFinite(c.t)&&c.t>=0&&c.t<=CUT_DURATION}
export const SHEET_POSES = ['ready','run','windup','contact','run2','low','recover','dash','serve','ultimate']
export function cutPresentation(t){
 const clamp=(n)=>Math.max(0,Math.min(1,n))
 const smooth=x=>{x=clamp(x);return x*x*(3-2*x)}
 const enter=smooth(t/.16),exit=smooth((t-.48)/.20)
 return {opacity:Math.min(enter,1-exit),shift:(1-enter)*-22+exit*25,zoom:1.025+clamp(t/CUT_DURATION)*.075,flash:Math.max(0,1-t/.10)}
}
export function poseState(p,ball,phase,time){
 const age=Math.max(0,.34-(p.swing||0)),hit=(p.swing||0)>0&&p.last&&!p.pending
 const movement=Math.hypot(p.dx||0,p.dz||0)
 const incoming=phase==='rally'&&ball&&ball.from!==p.i
 const near=incoming&&Math.hypot(ball.tx-p.x,ball.tz-p.z)<2.35
 const high=near&&ball.y>1.18&&ball.t>.43
 const low=near&&ball.y<1.25&&ball.t>.55
 if(hit){
  if(p.last==='ultimate'){
   if(age<.265)return {key:'ultimate',bounce:.10*Math.max(0,1-age*2.5),lean:0,scale:1.05}
   return {key:'ready',bounce:0,lean:0,scale:1}
  }
  if(p.last==='serve'){
   if(age<.265)return {key:'serve',bounce:.02,lean:0,scale:1}
   return {key:'ready',bounce:0,lean:0,scale:1}
  }
  const lowShot=['drop','net','drive'].includes(p.last)||ball?.sy<1.18
  if(age<.09)return {key:lowShot?'low':'contact',bounce:0,lean:0,scale:1}
  if(age<.265)return {key:lowShot?'low':'recover',bounce:0,lean:0,scale:1}
  return {key:'ready',bounce:0,lean:0,scale:1}
 }
 if(p.dash>0&&['serve','rally'].includes(phase)){
  return {key:'dash',bounce:.075,lean:(p.dx||0)*-.12,scale:1}
 }
 if(!idleChargeStance(p,phase)&&high&&!p.moving)return {key:low?'low':'windup',bounce:0,lean:0,scale:1}
 if(p.moving&&movement>.05&&['serve','rally'].includes(phase)){
  const step=Math.sin(time*17)
  return {key:step>=0?'run':'run2',bounce:Math.abs(step)*.065,lean:(p.dx||0)*-.07,scale:1}
 }
 return {key:'ready',bounce:.013*Math.sin(time*4),lean:0,scale:1}
}
export function viewSide(playerIndex,forceFront=false){return forceFront||playerIndex===1?'front':'back'}

// Motion follows distance travelled, so pushing against a boundary cannot restart a stride.
export function animatePose(track,p,ball,phase,time,dt){
 const pose=poseState(p,ball,phase,time)
 const travel=Math.hypot(p.x-(track.x??p.x),p.z-(track.z??p.z))
 track.x=p.x;track.z=p.z
 const step=Math.min(.06,Math.max(0,dt)),speed=step&&travel<1?travel/step:0
 track.speed=((track.speed||0)-speed)*Math.exp(-step*19)+speed
 const active=['serve','rally'].includes(phase)
 const walking=active&&track.speed>.35&&(phase==='serve'||track.speed<3.9||(track.movingTime||0)<.12)&&!(p.dash>0)
 track.movingTime=active&&speed>.2?(track.movingTime||0)+step:0
 if(!active||track.speed<.3)track.stride=0
 else if(travel<1)track.stride=((track.stride||0)+travel*(walking?1.95:2.75))%(Math.PI*2)
 const f=Math.sin(track.stride||0),breath=Math.sin(time*2.9+p.id*.85)
 if(['run','run2','ready'].includes(pose.key)&&!p.swing){
  if(active&&track.speed>.35){
   pose.key=Math.abs(f)<(walking?.55:.25)?'ready':f>0?'run':'run2'
   pose.bounce=f*f*(walking?.028:p.dash>0?.105:.069)
   pose.lean=-(p.dx||0)*(walking?.026:p.dash>0?.125:.067)
  }else{
   pose.key='ready';pose.bounce=0;pose.lean=.012*breath
   pose.scale=1+.006*breath
  }
 }
 if(pose.key==='windup')pose.lean=.024
 if(pose.key==='contact'||pose.key==='recover'){
  const progress=1-p.swing/.34
  const strength=p.last==='smash'?1.25:p.last==='clear'?.82:.65
  pose.lean=-.048*strength*Math.sin(progress*Math.PI*1.5)
  pose.bounce=.095*strength*Math.max(0,1-progress*2.1)**2
  pose.scale=1+.025*strength*Math.sin(Math.PI*Math.max(0,Math.min(1,progress)))
 }
 const ease=1-Math.exp(-step*30)
 for(const key of ['scale','lean','bounce']){
  track[key]=step&&track[key]!=null?track[key]+(pose[key]-track[key])*ease:pose[key]
  pose[key]=track[key]
 }
 return pose
}
