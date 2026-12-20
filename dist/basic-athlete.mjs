import * as T from './three.module.min.js'
// One neutral loading/error athlete for every champion, independent of legacy art.
export function basicAthlete(){
 const root=new T.Group(), body=new T.Group();root.add(body)
 const gray=new T.MeshStandardMaterial({color:0x98a8b9,roughness:.7}),dark=new T.MeshStandardMaterial({color:0x384b61}),white=new T.MeshStandardMaterial({color:0xdde8ef})
 function piece(parent,geo,mat,x,y,z){const m=new T.Mesh(geo,mat);m.position.set(x,y,z);m.castShadow=true;parent.add(m);return m}
 piece(body,new T.CapsuleGeometry(.24,.36,5,12),gray,0,.9,0)
 piece(body,new T.SphereGeometry(.32,16,12),white,0,1.43,0)
 const arms=[],legs=[]
 for(const s of [-1,1]){
  const arm=new T.Group();arm.position.set(s*.31,1.12,0);body.add(arm);arms.push(arm)
  piece(arm,new T.CapsuleGeometry(.085,.25,4,10),gray,0,-.16,0)
  const hand=piece(arm,new T.SphereGeometry(.10,10,8),white,0,-.33,0)
  const leg=new T.Group();leg.position.set(s*.13,.61,0);body.add(leg);legs.push(leg)
  piece(leg,new T.CapsuleGeometry(.11,.29,4,10),dark,0,-.21,0);piece(leg,new T.BoxGeometry(.21,.14,.31),white,0,-.53,.07)
  if(s===-1){const racket=new T.Group();racket.position.copy(hand.position);racket.rotation.z=-.8;arm.add(racket);piece(racket,new T.CylinderGeometry(.016,.016,.33,10),dark,0,.165,0);root.userData.rim=piece(racket,new T.TorusGeometry(.13,.013,8,30),white,0,.43,0)}
 }
 return {root,body,arms,legs,rim:root.userData.rim,track:{speed:0,step:0,wind:0}}
}
export function drawBasic(rig,p,time=0,dt=0){
 const moving=Math.min(1,Math.hypot(p.dx||0,p.dz||0)),swing=p.swing?Math.sin(Math.PI*Math.min(1,p.swing/.34)):0
 const step=time*12;rig.body.position.y=.014*Math.sin(time*3)+moving*.025*Math.abs(Math.sin(step))
 rig.legs.forEach((leg,i)=>leg.rotation.x=Math.sin(step+i*Math.PI)*moving*.55)
 rig.arms[0].rotation.x=-.45-swing*1.9+Math.sin(step)*moving*.2;rig.arms[0].rotation.z=-.15-swing*.6
 rig.arms[1].rotation.x=Math.sin(step+Math.PI)*moving*.3
}
