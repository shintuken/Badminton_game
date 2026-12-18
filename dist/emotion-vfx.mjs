import * as T from './three.module.min.js'
const colors=[0xaaf1ff,0xff9c57,0x91ffd6,0xffd486,0xdab0ff]
const crystal=new T.OctahedronGeometry(.085),ember=new T.ConeGeometry(.055,.19,5),wind=new T.TorusGeometry(.13,.018,4,12,1.8),stone=new T.DodecahedronGeometry(.09),bolt=new T.BoxGeometry(.05,.22,.04)
const geometry=[crystal,ember,wind,stone,bolt]
export class EmotionVFX{
 constructor(parent,id){
  this.id=id
  this.root=new T.Group();this.root.visible=false;parent.add(this.root)
  this.particles=Array.from({length:10},(_,j)=>{
   const mat=new T.MeshBasicMaterial({color:j%3===0?0xffffff:colors[id],transparent:true,opacity:0,depthWrite:false})
   const m=new T.Mesh(geometry[id],mat);this.root.add(m);return m
  })
  this.rings=Array.from({length:2},()=>{const m=new T.Mesh(new T.RingGeometry(.8,.84,40),new T.MeshBasicMaterial({color:colors[id],side:T.DoubleSide,transparent:true,depthWrite:false}));m.rotation.x=-Math.PI/2;this.root.add(m);return m})
 }
 draw(state,pose,enabled){
  this.root.visible=!!(enabled&&state?.kind==='win'&&pose.energy>.02)
  if(!this.root.visible)return
  const t=state.age/state.duration,p=pose.energy,id=this.id
  this.particles.forEach((m,j)=>{
   const a=j*Math.PI*2/10+t*(id===2?9:3),r=(id===3?.65: .27)+p*(id===3?.65:.50)
   m.position.set(Math.cos(a)*r,id===3?.17+.36*p*(j%3)/3:.48+.9*(j%5)/4+.32*p,Math.sin(a)*r)
   m.rotation.set(a,t*6,j*.86+t*4);m.scale.setScalar(.45+.85*p);m.material.opacity=.8*p
  })
  this.rings.forEach((m,j)=>{m.visible=id===2||id===3||id===4;m.position.y=id===2?.85+j*.38:.105+j*.015;m.scale.setScalar(.50+p*(.85+j*.4));m.material.opacity=p*(.42-j*.1)})
 }
}
