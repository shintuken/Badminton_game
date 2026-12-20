// Isolated offline review. Uses the same LabMatch rescue gates and real J/Shift input.
import {LabMatch} from './lab-engine.mjs'
import {flightPosition} from './engine.mjs'
export const DIVE_CASES={
 left:{label:'Cứu cầu trái',dir:[-1,0],z:4,type:'smash'},
 right:{label:'Cứu cầu phải',dir:[1,0],z:4,type:'smash'},
 front:{label:'Cứu bỏ nhỏ',dir:[0,-1],z:4.5,type:'drop'},
 diagonal:{label:'Chéo phải',dir:[.707,-.707],z:4.5,type:'smash'},
 diagonalLeft:{label:'Chéo trái',dir:[-.707,-.707],z:4.5,type:'smash'},
 lunge:{label:'Lunge Save',dir:[1,0],z:4,type:'drop',lunge:true},
 miss:{label:'Ngoài tầm cứu',dir:[1,0],z:4,type:'smash',miss:true}
}
export function makeDiveReview(kind,event=()=>{},options={}){
 const sc=DIVE_CASES[kind];if(!sc)throw Error('Unknown rescue')
 const m=new LabMatch([options.hero??2,(options.hero??2)===1?2:1],'duo',['normal','normal'],event,options),p=m.p[0]
 m.phase='rally';m.server=1;p.x=0;p.z=sc.z
 const d=m.reach(p)+(sc.lunge?.55:sc.miss?3.2:1.3),[dx,dz]=sc.dir
 const x=p.x+dx*d,z=p.z+dz*d
 // Late incoming shuttle: controlled repeatable fixture; actual hit eligibility remains engine-owned.
 const sy=1.3,arc=.75,t=.80,duration=2.8
 m.ball={from:1,type:sc.type,sx:x,sz:z-.20,sy,tx:x,tz:z,arc,duration,t,elapsed:t*duration,curve:0}
 Object.assign(m.ball,flightPosition(m.ball,t))
 m.review={kind,sc,auto:false,age:0,started:false,released:false}
 return m
}
export function diveReviewInput(m,dt,manual=[[0,0],[0,0]]){
 const r=m.review;if(!r||!r.auto||m.phase!=='rally'||m.ball.from===0)return manual
 r.age+=dt
 if(r.sc.lunge){
  if(!r.started&&r.age>=.065){r.started=true;m.action(0,4,0)}
  return r.started?[[0,0],[0,0]]:[r.sc.dir,[0,0]]
 }
 if(!r.started&&r.age>=.08){r.started=true;m.dash(0,r.sc.dir);m.press(0,4)}
 if(r.started&&!r.released&&r.age>=.13){r.released=true;m.release(0,4)}
 return [[0,0],[0,0]]
}
export const DIVE_DIRECTIONS=['Forward','Forward_Left','Forward_Right','Left','Right'].map(n=>'Dive_Save_'+n)
export const DIVE_CLIP_NAMES=[...DIVE_DIRECTIONS,'Dive_Save_V3','Dive_Save_V3_PoseBlock']
// Authored local +X is character-left. P1 faces world -Z and P2 +Z.
export function directionalDive(dir,i=0){
 const sign=i?1:-1,angle=Math.atan2(dir[0]*sign,dir[1]*sign),a=Math.abs(angle),left=angle>=0
 const nominal=a<Math.PI/8?0:a<3*Math.PI/8?Math.PI/4:Math.PI/2
 const name='Dive_Save_'+(nominal===0?'Forward':nominal===Math.PI/4?'Forward_'+(left?'Left':'Right'):(left?'Left':'Right'))
 return {name,yaw:(i?0:Math.PI)+angle-(left?nominal:-nominal)}
}
export function selectDiveClip(clips){
 return clips.find(c=>DIVE_CLIP_NAMES.includes(c.name)&&c.duration>=1.25&&c.duration<=1.55&&c.tracks.length>=20)
}
export function diveClipProgress(p,match){
 if(p.diving>0)return 1/3+2/3*(1-Math.min(1,p.diving/match.lab.diveAnimation))
 if(p.dash>0&&match.review&&!match.review.sc.lunge&&match.ball?.from!==p.i&&match.diveEligible(p)){
  return Math.min(1/3,Math.max(0,match.time-p.diveAt)/.085/3)
 }
 return null
}
