// V4.6: cosmetic pose selection using the accepted contact, never input or hit range.
import * as T from './three.module.min.js'
import {DEFENSE_FEEL as F} from './skill-balance.mjs'
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x))
export function defenseProfile(p,b,reach,age=0){
 if(!p||!b||b.from!==p.i||!p.swing||p.pending||!b.returnFrom||b.ultimate||b.counter||['serve','smash','ultimate'].includes(b.type))return null
 reach=b.returnReach??reach
 const x=(b.sx-(b.returnX??p.x))*(p.i?-1:1),z=(b.sz-(b.returnZ??p.z))*(p.i?1:-1),y=b.sy
 if(![x,z,y,reach].every(Number.isFinite)||reach<=0)return null
 const ratio=Math.hypot(x,z)/reach
 const kind=y<F.lowHeight||(['drop','net'].includes(b.returnFrom)&&Math.abs(b.sz)<F.netDepth&&y<1.35)?'low':
 z< -F.backDepth?'rear':
 x< -F.backhandOffset?'backhand':
 Math.abs(x)/reach>F.wideRatio||ratio>.81?'forehand':
 b.returnFrom==='smash'?'block':null
 if(!kind)return null
 const t=clamp(age/F.recover,0,1),weight=1-t*t*(3-2*t),side=Math.abs(x)>.06?Math.sign(x):1
 return {kind,weight,side,x,z,y,ratio,...F.profiles[kind]}
}
const getPos=b=>b.getWorldPosition(new T.Vector3())
const getQ=b=>b.getWorldQuaternion(new T.Quaternion())
function rotateToward(b,from,to,weight,maxAngle){
 if(from.lengthSq()<1e-8||to.lengthSq()<1e-8)return
 const delta=new T.Quaternion().setFromUnitVectors(from.normalize(),to.normalize())
 const desired=getQ(b.parent).invert().multiply(delta.multiply(getQ(b))).normalize()
 const angle=b.quaternion.angleTo(desired)
 b.quaternion.slerp(desired,Math.min(weight,angle>0?maxAngle/angle:1))
 b.updateWorldMatrix(false,true)
}
// Aim the racket sweet spot toward the real contact point, keeping bone lengths,
// original hand grip, and bounded joint angles. All corrections fade over recovery.
export function aimDefenseRacket(glb,layer,ball,pose){
 if(!pose||!glb.racket||pose.weight<=0)return false
 const upper=glb.bones['mixamorig:RightArm'],elbow=glb.bones['mixamorig:RightForeArm'],hand=glb.bones['mixamorig:RightHand']
 if(!upper||!elbow||!hand)return false
 glb.root.updateWorldMatrix(true,true)
 const target=layer.localToWorld(new T.Vector3(ball.sx,ball.sy,ball.sz))
 const shoulder=getPos(upper),joint=getPos(elbow),wrist=getPos(hand)
 const reachDir=target.clone().sub(shoulder)
 if(reachDir.lengthSq()<.0001)return false
 reachDir.normalize()
 const racketHead=glb.racket.localToWorld(new T.Vector3(0,.475,0))
 const lever=clamp(wrist.distanceTo(racketHead),.35,.65)
 const a=shoulder.distanceTo(joint),b=joint.distanceTo(wrist)
 if(a<.025||b<.025)return false
 const axis=target.clone().addScaledVector(reachDir,-lever).sub(shoulder)
 if(axis.lengthSq()<1e-6)return false
 const dist=clamp(axis.length(),Math.abs(a-b)+.004,a+b-.004)
 axis.normalize()
 const pole=joint.clone().sub(shoulder).addScaledVector(axis,-joint.clone().sub(shoulder).dot(axis))
 if(pole.lengthSq()<1e-8)return false
 pole.normalize()
 const along=(a*a-b*b+dist*dist)/(2*dist),height=Math.sqrt(Math.max(0,a*a-along*along))
 const desiredJoint=shoulder.clone().addScaledVector(axis,along).addScaledVector(pole,height)
 const desiredWrist=shoulder.clone().addScaledVector(axis,dist)
 const w=pose.arm*pose.weight
 rotateToward(upper,joint.sub(shoulder),desiredJoint.sub(shoulder),w,1.0)
 const ej=getPos(elbow)
 rotateToward(elbow,getPos(hand).sub(ej),desiredWrist.sub(ej),w,1.2)
 const newWrist=getPos(hand),head=glb.racket.localToWorld(new T.Vector3(0,.475,0)),grip=getPos(glb.racket)
 rotateToward(hand,head.sub(grip),target.clone().sub(newWrist),w,1.35)
 return true
}
