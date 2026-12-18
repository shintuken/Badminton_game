// Presentation only. No physics, input, hitbox or cooldown changes.
import * as T from './three.module.min.js'
import {DASH_BALANCE as D, DASH_FEEL as F} from './skill-balance.mjs'
const clamp=x=>Math.max(0,Math.min(1,x))
const smooth=x=>{x=clamp(x);return x*x*(3-2*x)}
export function dashPose(age){
 if(age<0||age>=D.duration+F.recoverTime)return {stretch:1,squash:1,lean:0}
 if(age<D.duration){
  const t=clamp(age/D.duration), peak=1-.32*t
  return {stretch:1+F.stretch*peak,squash:1-F.squash*peak,lean:F.lean*peak}
 }
 const k=1-smooth((age-D.duration)/F.recoverTime)
 return {stretch:1-F.brakeSquash*k,squash:1+F.brakeStretch*k,lean:-F.lean*.25*k}
}
// Bake the currently rendered skin into ordinary geometry in playLayer space.
// A ghost must not retain live skeleton or stale bind matrices. In particular
// attached skins cancel the CURRENT world transform, not the bind-pose transform.
export function cloneDashPose(model,layer,color,opacity){
 layer.updateWorldMatrix(true,false)
 model.updateMatrixWorld(true)
 const inverse=layer.matrixWorld.clone().invert(),group=new T.Group(),mats=[],owned=[]
 const material=new T.MeshBasicMaterial({color,transparent:true,opacity,depthWrite:false,toneMapped:false})
 mats.push(material)
 const visit=(source)=>{
  if(!source.visible)return
  let m,baked=false
  if(source.isSkinnedMesh){
   const position=source.geometry.getAttribute('position'),geometry=new T.BufferGeometry()
   const points=new Float32Array(position.count*3),v=new T.Vector3()
   const toLayer=new T.Matrix4().multiplyMatrices(inverse,source.matrixWorld)
   // Same vertex skinning as the live WebGL mesh, after updateMatrixWorld.
   for(let i=0;i<position.count;i++){
    source.getVertexPosition(i,v).applyMatrix4(toLayer)
    v.toArray(points,i*3)
   }
   geometry.setAttribute('position',new T.BufferAttribute(points,3))
   if(source.geometry.index)geometry.setIndex(source.geometry.index.clone())
   geometry.setDrawRange(source.geometry.drawRange.start,source.geometry.drawRange.count)
   owned.push(geometry)
   m=new T.Mesh(geometry,material);baked=true
  }else if(source.isMesh)m=new T.Mesh(source.geometry,material)
  else if(source.isSprite&&source.material.map){
   const mat=new T.SpriteMaterial({map:source.material.map,color,transparent:true,opacity,depthWrite:false,toneMapped:false,rotation:source.material.rotation})
   mats.push(mat);m=new T.Sprite(mat);m.center.copy(source.center)
  }
  if(m){
   m.matrixAutoUpdate=false
   if(!baked)m.matrix.multiplyMatrices(inverse,source.matrixWorld)
   m.matrix.decompose(m.position,m.quaternion,m.scale)
   m.frustumCulled=false;m.castShadow=false;m.receiveShadow=false;group.add(m)
  }
  for(const child of source.children)visit(child)
 }
 const {glb,rig,art}=model.userData
 if(glb?.root.visible)visit(glb.root)
 else if(rig?.root.visible)visit(rig.root)
 else if(art?.sprite.visible)visit(art.sprite)
 group.userData.materials=mats
 group.userData.ownedGeometry=owned
 group.userData.samplePosition=model.getWorldPosition(new T.Vector3()).applyMatrix4(inverse)
 return group
}
export function disposeDashPose(group){
 for(const geo of group.userData.ownedGeometry||[])geo.dispose()
 for(const mat of group.userData.materials||[])mat.dispose()
}
export class DashFeel{
 constructor(layer){this.layer=layer;this.states=[null,null];this.effects=[]}
 start(i,data,player,enabled,softFlash){
  this.states[i]=null
  if(!enabled)return
  const [dx,dz]=data?.direction||player.burst||player.aim||[0,0]
  const len=Math.hypot(dx,dz)||1,dir=new T.Vector3(dx/len,0,dz/len)
  const start=new T.Vector3(data?.x??player.x,.14,data?.z??player.z)
  this.states[i]={age:0,dir,start,samples:0,softFlash,lastSample:null}
  this.ring(start)
  this.dust(start,dir)
 }
 add(mesh,life,update,dispose){
  this.layer.add(mesh);this.effects.push({mesh,age:0,life,update,dispose})
 }
 ring(start){
  const m=new T.Mesh(new T.TorusGeometry(.34,.025,6,32),new T.MeshBasicMaterial({color:F.color,opacity:.73,transparent:true,depthWrite:false,toneMapped:false}))
  m.rotation.x=-Math.PI/2;m.position.copy(start)
  this.add(m,F.ringTime,(t)=>{m.scale.setScalar(1+2.1*t);m.material.opacity=.73*(1-t)},()=>{m.geometry.dispose();m.material.dispose()})
 }
 dust(pos,dir){
  const side=new T.Vector3(-dir.z,0,dir.x)
  for(let j=0;j<F.dustCount;j++){
   const m=new T.Mesh(new T.IcosahedronGeometry(.06,0),new T.MeshBasicMaterial({color:j%2?0xe6e1d0:0xabd9d5,transparent:true,opacity:.6,depthWrite:false}))
   const spread=(j%5-2)*.12,origin=pos.clone().addScaledVector(side,spread),v=dir.clone().multiplyScalar(-(.55+(j%4)*.28)).addScaledVector(side,spread)
   m.position.copy(origin)
   this.add(m,F.dustTime,t=>{m.position.copy(origin).addScaledVector(v,t);m.position.y+=.20*Math.sin(Math.PI*t);m.scale.setScalar(1+t*.6);m.material.opacity=.62*(1-t)},()=>{m.geometry.dispose();m.material.dispose()})
  }
  for(let j=0;j<4;j++){
   const origin=pos.clone().addScaledVector(side,(j-1.5)*.13),m=new T.Mesh(new T.BoxGeometry(.025,.018,.50+j*.09),new T.MeshBasicMaterial({color:F.color,transparent:true,opacity:.7,depthWrite:false,toneMapped:false}))
   m.rotation.y=Math.atan2(dir.x,dir.z);m.position.copy(origin)
   this.add(m,F.slashTime,t=>{m.position.copy(origin).addScaledVector(dir,-t*.75);m.scale.z=1-t*.8;m.material.opacity=.7*(1-t)},()=>{m.geometry.dispose();m.material.dispose()})
  }
 }
 pose(i,model,player,allow){
  const s=this.states[i];if(!s||!allow)return
  const p=dashPose(s.age)
  const local=s.dir.clone().applyQuaternion(model.quaternion.clone().invert())
  model.scale.set(1+(p.stretch-1)*Math.abs(local.x),p.squash,1+(p.stretch-1)*Math.abs(local.z))
  if(s.dir.lengthSq())model.rotateOnWorldAxis(new T.Vector3(s.dir.z,0,-s.dir.x),p.lean)
 }
 frame(dt,models,players,enabled,live){
  if(!enabled||!live){this.clear();return}
  for(let i=0;i<2;i++){
   const s=this.states[i];if(!s)continue
   const model=models[i],p=players[i]
   if(!model?.visible){this.states[i]=null;continue}
   // Sample only distinct *displayed* positions, never extrapolate from dash direction.
   this.layer.updateWorldMatrix(true,false)
   const sample=model.getWorldPosition(new T.Vector3()).applyMatrix4(this.layer.matrixWorld.clone().invert())
   const moved=!s.lastSample||sample.distanceTo(s.lastSample)>=.09
   if(s.age<D.duration&&s.samples<F.ghostCount&&moved&&s.age+1e-6>=s.samples*D.duration/F.ghostCount){
    const white=s.samples===0&&!s.softFlash
    const g=cloneDashPose(model,this.layer,white?0xffffff:F.color,white?F.flashOpacity:F.ghostOpacity)
    const life=white?F.flashTime:F.ghostTime,alpha=white?F.flashOpacity:F.ghostOpacity
    this.add(g,life,t=>{for(const m of g.userData.materials)m.opacity=alpha*(1-t)},()=>disposeDashPose(g))
    s.lastSample=sample;s.samples++
   }
   // Tapered wind slash from actual travel (including wall/crater stops).
   if(s.age<D.duration&&s.dir.lengthSq()&&Math.hypot(sample.x-s.start.x,sample.z-s.start.z)>.12){
    const a=s.start.clone(),b=new T.Vector3(sample.x,.42,sample.z),len=a.distanceTo(b)
    if(!s.slash){
     const m=new T.Mesh(new T.ConeGeometry(.16,1,3),new T.MeshBasicMaterial({color:F.color,transparent:true,opacity:.48,depthWrite:false,toneMapped:false}))
     s.slash=m;this.add(m,D.duration+F.slashTime,t=>{m.material.opacity=.48*(1-t)},()=>{m.geometry.dispose();m.material.dispose()})
    }
    s.slash.position.copy(a).lerp(b,.5);s.slash.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),a.clone().sub(b).normalize());s.slash.scale.y=len
   }
   if(s.age<D.duration&&s.age+dt>=D.duration)this.dust(new T.Vector3(sample.x,.14,sample.z),s.dir)
   s.age+=dt
   if(s.age>=D.duration+F.recoverTime)this.states[i]=null
  }
  for(let j=this.effects.length-1;j>=0;j--){
   const f=this.effects[j];f.age+=dt
   if(f.age>=f.life){this.layer.remove(f.mesh);f.dispose();this.effects.splice(j,1)}
   else f.update(f.age/f.life)
  }
 }
 clear(){for(const f of this.effects){this.layer.remove(f.mesh);f.dispose()}this.effects=[];this.states=[null,null]}
}
