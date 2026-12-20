// Court-space, presentation-only impact and racket aftertrail.
import * as T from './three.module.min.js'
import {SMASH_FEEL} from './skill-balance.mjs'
import {smashProfile} from './shot-feel.mjs'
const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z)
const up=V(0,1,0)
function material(color){return new T.MeshBasicMaterial({color,transparent:true,depthWrite:false,side:T.DoubleSide,toneMapped:false,blending:T.AdditiveBlending})}
export function racketPoints(layer,model){
 const {glb,rig}=model.userData
 let object,lo,hi
 if(glb?.root.visible&&glb.racket){object=glb.racket;lo=V(0,.35,0);hi=V(0,.59,0)}
 else if(rig?.root.visible&&rig.rim){object=rig.rim;lo=V(0,-.19,0);hi=V(0,.19,0)}
 else return null // Don't invent a racket position for sprite/embedded weapon.
 object.updateWorldMatrix(true,false)
 layer.updateWorldMatrix(true,false)
 return [layer.worldToLocal(object.localToWorld(lo)),layer.worldToLocal(object.localToWorld(hi))]
}
export class SmashFeel{
 constructor(layer){
  this.layer=layer;this.effects=[];this.swings=[null,null];this.lastShot=null
  this.glows=Array.from({length:2},()=>{const m=new T.Mesh(new T.SphereGeometry(.095,12,8),material(0xffce72));m.visible=false;layer.add(m);return m})
 }
 add(mesh,life,update){this.layer.add(mesh);this.effects.push({mesh,life,max:life,update})}
 clear(){
  for(const e of this.effects){this.layer.remove(e.mesh);e.mesh.geometry.dispose();e.mesh.material.dispose()}
  this.effects=[];this.swings=[null,null];this.lastShot=null;this.glows.forEach(m=>m.visible=false)
 }
 profile(ball){
  const l=this.lastShot
  return l&&ball&&l.from===ball.from&&l.sx===ball.sx&&l.sz===ball.sz&&l.sy===ball.sy?l.profile:smashProfile(ball?.type,ball?.charge,false,ball?.ultimate)
 }
 start(i,data,b,color,enabled,soft,previous=null){
  const profile=smashProfile(data.type,data.charge,data.q==='perfect',data.ultimate)
  if(!profile||!b)return false
  this.lastShot={from:i,sx:b.sx,sy:b.sy,sz:b.sz,profile}
  if(!enabled)return true
  const origin=V(b.sx,b.sy,b.sz),dir=V(b.tx-b.sx,0,b.tz-b.sz).normalize()
  if(!dir.lengthSq())dir.z=i?1:-1
  const hue=profile.tier==='ultimate'?color:profile.tier==='perfect'?0xffe7a0:0xffa646
  const alpha=soft?.33:profile.tier==='ultimate'?.85:.64
  this.swings[i]={life:SMASH_FEEL.recoverTime,prev:previous,color:hue,alpha}
  const flash=new T.Mesh(new T.OctahedronGeometry(1),material(0xfff2cf))
  flash.position.copy(origin)
  this.add(flash,.09,(m,t)=>{m.scale.setScalar(profile.radius*(.65+.8*t));m.material.opacity=alpha*.9*(1-t)**2})
  const ring=new T.Mesh(new T.RingGeometry(.82,1,32),material(hue))
  ring.position.copy(origin);ring.quaternion.setFromUnitVectors(V(0,0,1),dir)
  this.add(ring,SMASH_FEEL.burstTime,(m,t)=>{m.scale.setScalar(profile.radius*(.45+2*t));m.material.opacity=alpha*.72*(1-t)**2})
  for(let n=0;n<profile.sparks;n++){
   const angle=n*Math.PI*2/profile.sparks
   const side=V(dir.z*Math.cos(angle),Math.sin(angle),-dir.x*Math.cos(angle))
   const ray=side.addScaledVector(dir,.65).normalize()
   const m=new T.Mesh(new T.ConeGeometry(.035,.45,5),material(n%3? hue:0xfffae3))
   m.quaternion.setFromUnitVectors(up,ray)
   this.add(m,.14+n%3*.025,(m,t)=>{m.position.copy(origin).addScaledVector(ray,profile.radius*(.25+2*t));m.scale.set(1-t,.55+.6*t,1-t);m.material.opacity=alpha*.8*(1-t)})
  }
  return true
 }
 frame(dt,models,players,enabled,live,windup,soft){
  if(!enabled||!live){this.clear();return}
  for(let i=0;i<2;i++){
   const pts=racketPoints(this.layer,models[i]),w=windup(i),g=this.glows[i],s=this.swings[i]
   g.visible=!!(pts&&w>0&&!s)
   if(g.visible){g.position.copy(pts[1]);g.scale.setScalar(.55+w*.85);g.material.opacity=(soft?.35:.72)*w}
   if(!s)continue
   s.life-=dt
   if(s.life<=0){this.swings[i]=null;continue}
   if(!pts){s.prev=null;continue}
   if(s.prev){
    const d=pts[1].distanceTo(s.prev[1])
    // No trail bridging teleports or animation discontinuities.
    if(d>.012&&d<1.4){
     const geo=new T.BufferGeometry()
     geo.setAttribute('position',new T.Float32BufferAttribute([...s.prev[0],...s.prev[1],...pts[1],...s.prev[0],...pts[1],...pts[0]],3))
     const m=new T.Mesh(geo,material(s.color))
     this.add(m,SMASH_FEEL.ribbonTime,(m,t)=>{m.material.opacity=s.alpha*.68*(1-t)**2})
    }
   }
   s.prev=pts
  }
  for(let n=this.effects.length-1;n>=0;n--){
   const e=this.effects[n];e.life-=dt
   if(e.life<=0){this.layer.remove(e.mesh);e.mesh.geometry.dispose();e.mesh.material.dispose();this.effects.splice(n,1)}
   else e.update(e.mesh,1-e.life/e.max)
  }
 }
}
