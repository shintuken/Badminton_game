// V4.5 – motion presentation. Never mutates Match player positions or inputs.
import * as T from './three.module.min.js'
import {MOVEMENT_FEEL as F} from './skill-balance.mjs'
const clamp=(v,a,b)=>Math.min(b,Math.max(a,v)),ease=(v,target,dt,k)=>v+(target-v)*(1-Math.exp(-dt*k))
export function motionState(){return {x:null,z:null,speed:0,dirX:0,dirZ:0,phase:0,moving:false,start:0,turn:0,turnSign:0,brake:0,leanX:0,leanZ:0,charge:0,cooldown:0,dust:false,still:0}}
export function updateMotion(s,p,phase,dt,allow=true,charge=0){
 s.dust=false
 const dx=p.x-(s.x??p.x),dz=p.z-(s.z??p.z),d=Math.hypot(dx,dz)
 const live=phase==='serve'||phase==='rally'
 if(!live||!allow||d>F.teleport||s.x==null){
  Object.assign(s,motionState(),{x:p.x,z:p.z});return s
 }
 if(!(dt>0))return s
 s.x=p.x;s.z=p.z
 const displaced=d>Math.max(.0006,dt*.06),old=s.moving
 // 60 Hz simulation can produce an empty sample at >60 FPS.
 const elapsed=Math.min(.05,dt+s.still)
 s.still=displaced?0:Math.min(.05,s.still+dt)
 const moving=displaced||(old&&s.still<.035)
 const ux=displaced?dx/d:s.dirX,uz=displaced?dz/d:s.dirZ
 s.cooldown=Math.max(0,s.cooldown-dt)
 s.start*=Math.exp(-dt*8);s.turn*=Math.exp(-dt*7);s.brake*=Math.exp(-dt*9)
 let plant=false
 if(moving&&!old)s.start=1
 if(moving&&old){
  const dot=clamp(ux*s.dirX+uz*s.dirZ,-1,1)
  if(dot<F.turnDot){s.turn=(1-dot)*.5;s.turnSign=Math.sign(s.dirZ*ux-s.dirX*uz)||Math.sign(ux)||1;plant=true}
 }
 if(!moving&&old&&s.speed>.18){s.brake=1;plant=true}
 if(plant&&s.cooldown<=0){s.dust=true;s.cooldown=F.dustCooldown}
 s.speed=ease(s.speed,displaced?clamp(d/elapsed/F.referenceSpeed,0,1):moving?s.speed:0,dt,moving?19:22)
 s.leanX=ease(s.leanX,moving?ux:0,dt,16)
 s.leanZ=ease(s.leanZ,moving?uz:0,dt,16)
 s.charge=ease(s.charge,clamp(charge,0,1),dt,14)
 if(displaced){
  s.dirX=ux;s.dirZ=uz
  const sign=uz*(p.i?1:-1)<-.4?-1:1
  s.phase=(s.phase+2+sign*d/(F.walkCycle+(F.runCycle-F.walkCycle)*s.speed))%2
 }
 s.moving=moving
 return s
}
export function gaitProgress(s){return s.phase/2}
// Companion clips have baked horizontal hips offsets. Recenter each clone on the
// character's own neutral hips; keep Y and small natural lateral sway.
export function centerLocomotionClip(clip,neutral){
 if(!['walk','run'].includes(clip.name)||!neutral)return clip
 const tracks=clip.tracks.map(t=>{
  if(t.name!=='mixamorigHips.position')return t.clone()
  const c=t.clone(),v=c.values
  for(const k of [0,2]){
   let avg=0;for(let j=k;j<v.length;j+=3)avg+=v[j];avg/=v.length/3
   const origin=k===0?neutral.x:neutral.z
   for(let j=k;j<v.length;j+=3)v[j]=origin+clamp(v[j]-avg,-F.hipSway,F.hipSway)
  }
  return c
 })
 return new T.AnimationClip(clip.name,clip.duration,tracks)
}
// Short plant/pivot correction only. Limit world-space reach, never translate
// mesh root or game body. Solve thigh and shin rotations using existing knee pole.
const pos=o=>o.getWorldPosition(new T.Vector3()),rot=o=>o.getWorldQuaternion(new T.Quaternion())
function aimBone(bone,from,to){
 if(from.lengthSq()<1e-9||to.lengthSq()<1e-9)return
 const delta=new T.Quaternion().setFromUnitVectors(from.normalize(),to.normalize())
 const q=delta.multiply(rot(bone))
 bone.quaternion.copy(rot(bone.parent).invert().multiply(q)).normalize()
 bone.updateWorldMatrix(false,true)
}
export function plantLeg(upper,knee,foot,target,max=F.plantMax){
 const h=pos(upper),k=pos(knee),f=pos(foot),fq=rot(foot)
 const d=target.clone().sub(f);d.y=0
 if(d.lengthSq()<1e-8)return false
 d.clampLength(0,max)
 const desired=f.clone().add(d),axis=desired.clone().sub(h),a=h.distanceTo(k),b=k.distanceTo(f)
 if(Math.min(a,b)<.015||axis.length()<.015)return false
 const dist=clamp(axis.length(),Math.abs(a-b)+.003,a+b-.003)
 axis.normalize()
 const pole=k.clone().sub(h);pole.addScaledVector(axis,-pole.dot(axis))
 if(pole.lengthSq()<1e-7)return false
 pole.normalize()
 const along=(a*a-b*b+dist*dist)/(2*dist),height=Math.sqrt(Math.max(0,a*a-along*along))
 const kn=h.clone().addScaledVector(axis,along).addScaledVector(pole,height),end=h.clone().addScaledVector(axis,dist)
 aimBone(upper,k.clone().sub(h),kn.clone().sub(h))
 const k2=pos(knee),f2=pos(foot)
 aimBone(knee,f2.sub(k2),end.sub(k2))
 foot.quaternion.copy(rot(foot.parent).invert().multiply(fq)).normalize()
 foot.updateWorldMatrix(false,true)
 return true
}
export function applyPlant(glb,s,enabled,dt){
 const feet=['Left','Right'].map(side=>['UpLeg','Leg','Foot'].map(n=>glb.bones['mixamorig:'+side+n]))
 const root=glb.root
 if(!enabled||feet.some(a=>a.some(x=>!x))){s.feet=null;s.anchor=null;return}
 root.updateWorldMatrix(true,true)
 // Track positions in court space so the impact camera shake never moves anchors.
 const layer=root.parent?.parent
 if(!layer)return
 const now=feet.map(a=>layer.worldToLocal(pos(a[2])))
 if(s.dust&&s.feet&&dt>0){
  const index=s.feet[0].y<=s.feet[1].y?0:1
  s.anchor={index,p:s.feet[index].clone(),time:F.plantTime}
 }
 if(s.anchor){
  const a=s.anchor
  a.time-=dt
  if(a.time>0){
   const target=now[a.index].clone().lerp(a.p,clamp(a.time/F.plantTime,0,1))
   plantLeg(...feet[a.index],layer.localToWorld(target))
  }else s.anchor=null
 }
 s.feet=feet.map(a=>layer.worldToLocal(pos(a[2])))
}
