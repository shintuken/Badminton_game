import * as T from './three.module.min.js'
import {flightPosition,ULT_BALANCE} from './engine.mjs'
import {CONTACT_FEEL as C} from './skill-balance.mjs'
const up=new T.Vector3(0,1,0),a=new T.Vector3(),b=new T.Vector3()
// Tail points away from direction of flight. Analytic sampling, even at zero dt.
export function shuttleDirection(ball,out=new T.Vector3()){
 const t=Math.min(1,Math.max(0,ball.t||0))
 let lo=Math.max(0,t-.007),hi=Math.min(1,t+.007)
 // Don't sample across the Zephyr turn discontinuity.
 if(ball.turn?.started&&t>=ULT_BALANCE.zephyrTurn)lo=Math.max(lo,ULT_BALANCE.zephyrTurn)
 const from=flightPosition(ball,lo),to=flightPosition(ball,hi)
 return out.set(from.x-to.x,from.y-to.y,from.z-to.z).normalize()
}
export function orientShuttle(shuttle,ball){
 const dir=shuttleDirection(ball,a)
 if(dir.lengthSq()>.5)shuttle.quaternion.setFromUnitVectors(up,dir)
}
export function trueShuttlePlain(ball){return !!(ball?.ultimate&&ball.decoy)}
export function contactStyle(type){return C[type]&&typeof C[type]==='object'?C[type]:null}
// Smaller while held. Ease to regular flight size just after contact.
export function shuttleVisualScale(phase,ball){
 if(phase==='serve')return C.serveScale
 if(phase==='rally'&&ball?.type==='serve'){
  const t=Math.min(1,Math.max(0,(ball.t||0)*(ball.duration||1)/C.serveReveal))
  return C.serveScale+(C.shuttleScale-C.serveScale)*t*t*(3-2*t)
 }
 return C.shuttleScale
}
export function makeShuttle(){
 const g=new T.Group()
 const white=new T.MeshStandardMaterial({color:0xfff8eb,roughness:.58,emissive:0xffebbd,emissiveIntensity:.46})
 const cream=new T.MeshStandardMaterial({color:0xffe9b5,roughness:.52,emissive:0xeab34c,emissiveIntensity:.35})
 const edge=new T.MeshBasicMaterial({color:0xfff8ee,toneMapped:false})
 const dark=new T.MeshStandardMaterial({color:0x33435f,roughness:.65})
 function add(geometry,mat,x,y,z){const m=new T.Mesh(geometry,mat);m.position.set(x,y,z);g.add(m);return m}
 const cork=add(new T.SphereGeometry(1,16,10),cream,0,0,0);cork.scale.set(.115,.115*.94,.115)
 add(new T.CylinderGeometry(.094,.107,.055,16),dark,0,.07,0)
 // Rounded cup and scalloped petal vanes, with contrast band and bright feather tips.
 add(new T.CylinderGeometry(.158,.077,.205,12,1,true),white,0,.188,0)
 for(let i=0;i<8;i++){
  const ang=i*Math.PI/4
  const feather=add(new T.SphereGeometry(1,8,5),white,Math.cos(ang)*.14,.24,Math.sin(ang)*.14)
  feather.scale.set(.047,.11,.047);feather.quaternion.setFromUnitVectors(up,b.set(Math.cos(ang)*.33,1,Math.sin(ang)*.33).normalize())
  add(new T.SphereGeometry(1,8,5),edge,Math.cos(ang)*.17,.325,Math.sin(ang)*.17).scale.setScalar(.025)
 }
 const rim=add(new T.TorusGeometry(.158,.009,5,24),edge,0,.29,0);rim.rotation.x=Math.PI/2
 g.scale.setScalar(C.shuttleScale)
 return g
}

// Visual contact only: use actual mesh support points, never alter engine trajectory.
const supportCache=new WeakMap(),supportV=new T.Vector3(),supportUp=new T.Vector3();
export function keepShuttleAboveCourt(shuttle,floor=.115){
 if(shuttle.position.y>=floor+.48*shuttle.scale.y)return;
 let points=supportCache.get(shuttle);
 if(!points){points=[];for(const child of shuttle.children){if(!child.geometry)continue;child.updateMatrix();const a=child.geometry.attributes.position;for(let i=0;i<a.count;i++)points.push(new T.Vector3().fromBufferAttribute(a,i).applyMatrix4(child.matrix))}supportCache.set(shuttle,points)}
 supportUp.set(0,1,0).applyQuaternion(shuttle.quaternion.clone().invert());let min=Infinity;
 for(const p of points)min=Math.min(min,supportV.copy(p).multiply(shuttle.scale).dot(supportUp));
 if(Number.isFinite(min))shuttle.position.y=Math.max(shuttle.position.y,floor-min);
}
