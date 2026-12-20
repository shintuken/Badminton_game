import assert from 'node:assert/strict';
import {Match,heroes} from './dist/engine.mjs';
import {DASH_BALANCE} from './dist/skill-balance.mjs';
let m=new Match();assert(m.hit(0));assert.equal(m.phase,'rally');assert.equal(m.ball.from,0);assert.equal(m.hit(0),false);
while(m.phase==='rally')m.update(.016);assert.equal(m.p[0].score,1);
for(let s=1;s<=2;s++){if(s===2){m.update(5.1);assert.equal(m.set,2);assert.equal(m.p[0].score,0);assert.equal(m.p[0].rage,0)}else m.update(1.4);while(m.phase!=='setbreak'&&m.phase!=='over'){if(m.phase==='serve')m.hit(m.server);else if(m.phase==='rally')m.point(0);else m.update(1.4)}}
assert.equal(m.phase,'over');assert.equal(m.p[0].sets,2);assert.deepEqual(m.history,[[8,0],[8,0]]);
for(let id=0;id<5;id++){let m=new Match([id,(id+1)%5]);let p=m.p[0];assert(m.active(0));assert(p.cd>0);assert(!m.active(0));p.dash=0;assert(!m.dash(0));assert.equal(p.charges,DASH_BALANCE.maxCharges);m.server=1;m.hit(1);m.ball.x=0;m.ball.y=1.5;m.ball.z=4;p.x=0;p.z=4;p.rage=99;assert(!m.hit(0,'ultimate'));p.rage=100;assert(m.hit(0,id===1?'smash':'ultimate'));assert.equal(p.rage,0);assert(m.ball.ultimate);assert.equal(p.stats.ult,1);}
for(let type of ['clear','drop','smash','drive','net']){let m=new Match();m.server=1;m.hit(1);Object.assign(m.ball,{x:0,y:2,z:4});assert(m.hit(0,type));assert.equal(m.ball.type,type);assert(m.ball.duration>0);}
let a=new Match([0,1],'ai','normal',()=>{},{rng:()=>.5});a.hit(0);for(let i=0;i<200;i++)a.update(.016);assert(a.p[1].stats.hits>0,'AI must return serve');
let t=new Match([0,1],'training');t.hit(0);t.point(0);assert.equal(t.p[0].score,0);t.update(1.3);assert.equal(t.server,1);
console.log('PASS: BO3, scoring, set reset, 5 heroes, cooldown, stamina, ultimate gate, five shots, AI, training');
import {scoreScene} from './dist/music.mjs'
assert.equal(scoreScene(null),'menu')
for(let i of [0,1])for(let id=0;id<5;id++){
 const g=new Match([id,id]);g.server=1-i;assert(g.action(1-i,4))
 assert.equal(scoreScene(g),'fight');g.p[i].score=6;assert.equal(scoreScene(g),'clutch')
 g.set=3;g.p[i].score=0;assert.equal(scoreScene(g),'clutch')
 g.p[i].rage=100;Object.assign(g.ball,{x:0,y:2,z:g.p[i].z});assert(g.action(i,id===1?5:6));assert(g.ball.ultimate);assert(!g.p[i].armed)
}
for(let [k,y,z,name] of [[4,1,1,'net'],[4,2,4,'drop'],[5,2,4,'smash'],[5,1,5,'smash']]){
 const g=new Match();g.server=1;g.action(1,4);Object.assign(g.ball,{x:0,y,z});g.p[0].z=z;assert(g.action(0,k));assert.equal(g.ball.type,name)
}
console.log('PASS simplified controls, music transitions, both players')
for(let id=0;id<5;id++){
 const g=new Match([id,1],'training');g.server=1;g.lesson=true
 for(let step=0;step<5;step++){
  for(let f=0;f<600&&!(g.phase==='rally'&&g.ball.from===1&&g.ball.t>=.83);f++)g.update(1/60)
  assert.notEqual(g.quality(g.p[0]),'miss')
  if(step===4){g.p[0].rage=100}
  assert(g.action(0,step===4?(id===1?5:6):step===3?5:4,step<3?.8:0))
  assert.equal(g.ball.type,step===4&&id!==1?'ultimate':step>=3?'smash':'clear')
 }
}
console.log('Tutorial shots passed')
import {Replay} from './dist/replay.mjs'
for(const dt of [.016,.05]){
 const tape=new Replay(),m=new Match([0,1],'duo','easy',(name)=>{if(name==='point')tape.finish(m)})
 m.hit(0)
 while(m.phase==='rally'){m.update(dt);if(m.phase==='rally')tape.record(m)}
 const state=JSON.stringify(m)
 assert(tape.start());let frames=0,last
 while(!tape.done){last=tape.sample(dt);assert(++frames<300)}
 assert.equal(last.ball.y,0);assert.equal(JSON.stringify(m),state)
 assert.equal(last.ball.z,m.ball.tz)
 m.resetPoint();assert(tape.start());assert.equal(tape.sample(dt).ball.from,0)
}
console.log('Replay: landing, restart and live state passed')

for(const i of [0,1]){
 const m=new Match(),p=m.p[i]
 m.server=i
 for(const d of [-1,1]){
  m.move(p,d,d,3)
  assert(Math.abs(p.x)<=1.6&&Math.abs(p.z-(i?-4:4))<=.75)
 }
 assert(!m.dash(i))
 m.hit(i)
 m.ball.duration=50
 p.x=0
 assert(m.dash(i,[-1,0]))
 assert.equal(p.dash,DASH_BALANCE.duration)
 assert.equal(p.recharge,DASH_BALANCE.cooldown)
 assert(!m.dash(i))
 for(let f=1;f<=250;f++){
  m.update(.01)
  assert.equal(p.charges,f===250?DASH_BALANCE.maxCharges:0)
 }
 const walkSpeed=4.05+p.h.s[0]*.24
 assert(Math.abs(-p.x-walkSpeed*DASH_BALANCE.duration*DASH_BALANCE.speedMultiplier)<1e-8)
 assert(Math.abs(-p.x/(walkSpeed*.19*2.8)-.5)<.01)
 assert(m.dash(i,[1,0]))
}
console.log('PASS serve boundaries, both dash pools and cooldown')

import {CUT_DURATION,cutPresentation,poseState,viewSide} from './dist/presentation.mjs'
for(let id=0;id<5;id++)for(let i=0;i<2;i++){
 const g=new Match([id,id],'duo','normal',(e)=>{
  if(e==='ultimate')g.presentationHold=true
 })
 g.server=1-i;assert(g.action(1-i,4));g.p[i].rage=100
 Object.assign(g.ball,{x:10,y:2,z:g.p[i].z});assert(!g.action(i,id===1?5:6));assert(!g.presentationHold,'miss must not freeze');assert.equal(g.p[i].rage,100)
 Object.assign(g.ball,{x:0,y:2,z:g.p[i].z});assert(g.action(i,id===1?5:6))
 assert(g.presentationHold);assert.equal(g.ball.t,0);assert.equal(g.p[i].rage,0)
 const state=JSON.stringify(g)
 for(let n=0;n<60;n++)g.update(.016,[[1,1],[-1,-1]])
 assert(!g.dash(i));assert(!g.active(1-i));assert(!g.action(1-i,4))
 assert.equal(JSON.stringify(g),state,'all gameplay state must freeze')
 assert.equal(g.p[i].stats.ult,1)
 g.presentationHold=false;g.update(.016)
 assert(g.ball.t>0);assert.equal(g.p[i].stats.ult,1)
 assert.equal(viewSide(i),i?'front':'back')
 assert.equal(poseState(g.p[i],g.ball,g.phase,g.time).key,id===1?'contact':'ultimate')
}
// The AI may launch an Ultimate from inside update(). Verify t is still exactly zero.
{
 const g=new Match([0,1],'ai','hard',(e)=>{if(e==='ultimate')g.presentationHold=true},{rng:()=>.5})
 g.action(0,4);g.p[1].rage=100;g.aiDelay=0;g.late=false
 g.readX=g.p[1].x;g.readZ=g.p[1].z
 Object.assign(g.ball,{x:0,y:2,z:g.p[1].z,t:.9})
 g.update(.016)
 assert(g.presentationHold);assert.equal(g.ball.from,1);assert.equal(g.ball.t,0)
 const state=JSON.stringify(g);g.update(.5);assert.equal(JSON.stringify(g),state)
}
assert.equal(cutPresentation(0).opacity,0)
assert.equal(cutPresentation(.34).opacity,1)
assert.equal(cutPresentation(CUT_DURATION).opacity,0)
console.log('PASS: 10 hero/side Ultimate freezes, AI freeze, single rage spend, resume, pose selection')
{
 const p={i:0,x:0,z:4,dx:1,dz:0,moving:true,aim:[0,0],swing:0}
 assert.equal(poseState(p,null,'serve',.05).key,'run')
 assert.equal(poseState(p,null,'serve',.25).key,'run2')
 Object.assign(p,{moving:false,swing:.34,last:'net'})
 assert.equal(poseState(p,{from:0,sy:.6},'rally',0).key,'low')
 p.last='smash';p.swing=.20
 assert.equal(poseState(p,{from:0,sy:2},'rally',0).key,'recover')
 p.swing=.02
 assert.equal(poseState(p,{from:0,sy:2},'rally',0).key,'ready')
 Object.assign(p,{swing:0,dash:.15,dx:1,dz:0,moving:true})
 assert.equal(poseState(p,null,'rally',.1).key,'dash')
 Object.assign(p,{dash:0,swing:.30,last:'serve'})
 assert.equal(poseState(p,{from:0,sy:1.3},'rally',0).key,'serve')
}
console.log('PASS: alternating run frames, low retrieval, contact and follow-through')
import {animatePose} from './dist/presentation.mjs'
{
 const g=new Match(),p=g.p[0],track={}
 p.moving=true;p.dx=1
 for(let n=0;n<90;n++)assert.equal(animatePose(track,p,null,'serve',n/60,1/60).key,'ready')
 const keys=new Set()
 for(let n=0;n<60;n++){p.x+=.09;keys.add(animatePose(track,p,null,'rally',n/60,1/60).key)}
 assert(keys.has('run')&&keys.has('run2')&&keys.has('ready'))
 for(const i of [1,0,1]){
   g.p.forEach(p=>p.score=7);g.hit(g.server);g.point(i)
   assert.equal(g.p[i].score,8);if(g.phase!=='over')g.update(5.2)
 }
 assert.equal(g.phase,'over');assert.deepEqual(g.history,[[7,8],[8,7],[7,8]])
}
console.log('PASS: motion, boundary idle, BO3 deciding 8–7')

import {champion,animate} from './dist/rig.mjs'
import {Vector3} from './dist/three.module.min.js'
for(const [id,h] of heroes.entries()){
 const r=champion(id,h)
 assert(r.suit.isSkinnedMesh && r.skeleton.bones.length>=19)
 for(const i of [0,1]){
  const p=new Match([id,id],'duo').p[i]
  r.root.position.set(p.x,0,p.z)
  r.root.rotation.y=i?0:Math.PI
  for(const last of ['serve','drive','drop','clear','smash','ultimate']){
   const side=i?1:-1
   const b={from:i,sx:-.62*side,sy:['drop','drive'].includes(last)?1.1:2.61,sz:p.z+.46*side}
   for(let j=0;j<=21;j++){
    Object.assign(p,{last,swing:Math.max(0,.34-j/60)})
    const before=JSON.stringify([p,b])
    animate(r,p,b,'rally',j/60,1/60)
    assert.equal(before,JSON.stringify([p,b]))
    assert(r.skeleton.boneMatrices.every(Number.isFinite))
    const head=r.rim.getWorldPosition(new Vector3())
    assert(Math.abs(head.distanceTo(r.grip.getWorldPosition(new Vector3()))-.85*r.unit)<1e-5)
    if(!j&&last!=='serve')assert(head.distanceTo(new Vector3(b.sx,b.sy,b.sz))<.01)
   }
  }
 }
}
console.log('Rig tests passed for both sides, 5 heroes and 6 strokes.')

for(let id=0;id<5;id++){
 const rig=champion(id,heroes[id])
 assert(rig.chibi,'all five heroes use the Little Legend rig')
 
 let tris=0,meshes=0
 rig.root.traverse(o=>{if(o.isMesh){meshes++;tris+=(o.geometry.index?.count??o.geometry.attributes.position.count)/3;assert(o.geometry.attributes.position.array.every(Number.isFinite));assert(o.geometry.attributes.normal.array.every(Number.isFinite))}})
 assert(tris<200000)
 let p=new Match([id,id],'duo').p[0]
 for(let t=0;t<75;t++){p.x+=.045;p.dx=1;p.dash=t>40?.1:0;animate(rig,p,null,'rally',t/60,1/60);assert(rig.skeleton.boneMatrices.every(Number.isFinite))}
 console.log('Chibi pilot',heroes[id].name,meshes+' meshes',tris+' triangles, blink/stride/dash passed')
}

{
 const g=new Match([0,1],'ai','normal')
 g.ball={x:0,y:2,z:4,from:1}
 g.launch(0,'ultimate','good',0)
 assert.equal(g.p[1].frost,0)
 assert.equal(g.ball.frost.applied,false)
 g.aiDelay=10;g.update(.2);assert.equal(g.ball.frost.applied,false)
 while(!g.ball.frost.applied)g.update(.01)
 assert.equal(g.p[1].frost,2.5)
 g.resetPoint();assert.equal(g.p[1].frost,2.5)

}
for(const aim of [-1,0,1]){
 const g=new Match([4,1],'ai','normal',()=>{},{rng:()=>.1})
 g.p[0].aim=[aim,0]
 const random=Math.random
 try{
  Math.random=()=>.1
  g.ball={x:0,y:2,z:4,from:1}
  g.launch(0,'ultimate','good',0)
 }finally{Math.random=random}
 const b=g.ball
 assert(b.decoy.active&&Math.abs(b.decoy.tx-b.tx)>=2.6)
 assert(b.decoy.tx*b.tx<=0&&Math.abs(b.decoy.tx)<=4.1*g.width)
 assert.equal(g.readX,b.decoy.tx)
 g.update(.43*b.duration)
 assert.equal(g.readX,b.tx)
 assert.equal(g.readZ,b.tz)
 assert(b.decoy.active)
 g.update(.34*b.duration)
 assert(!b.decoy.active)
}
console.log('PASS Lyra frost, Volt split and AI recovery')
import {readFile} from 'node:fs/promises'
import {loadGLB,loadGLBClips} from './dist/glb.mjs'
{
 const originalFetch=globalThis.fetch,OriginalImage=globalThis.Image
 try{
  globalThis.fetch=async url=>new Response(await readFile(new URL(url,import.meta.url)))
  // Node has no image decoder. Exercise the loader's texture fallback.
  globalThis.Image=class {set src(url){this.onerror()}}
  for(const [skin,partner] of [[7,7],[13,13],[2,5],[1,2]]){
   const url='./dist/models/poro/poro'+skin+'_idle.glb'
   const [other]=await loadGLBClips('./dist/models/poro/poro'+partner+'_jump.glb')
   const crowd=await Promise.all(Array.from({length:6},()=>loadGLB(url,{shareMaterials:true})))
   const first=crowd[0],names=[first.clips[0].name,other.name]
   assert(names.some(n=>/idle/i.test(n))&&names.some(n=>/jump/i.test(n)))
   const meshes=model=>{
    const result=[]
    model.root.traverse(o=>{if(o.isMesh)result.push(o)})
    return result
   }
   const refs=meshes(first)
   assert(refs.length)
   for(const copy of crowd.slice(1)){
    const parts=meshes(copy)
    assert.equal(parts.length,refs.length)
    parts.forEach((part,i)=>{
     assert.equal(part.geometry,refs[i].geometry)
     assert.equal(part.material,refs[i].material)
     if(part.isSkinnedMesh)assert.notEqual(part.skeleton.bones[0],refs[i].skeleton.bones[0])
    })
   }
   const independent=meshes(await loadGLB(url))[0]
   assert.equal(independent.geometry,refs[0].geometry)
   assert.notEqual(independent.material,refs[0].material)
  }
 }finally{
  globalThis.fetch=originalFetch
  if(OriginalImage===undefined)delete globalThis.Image
  else globalThis.Image=OriginalImage
 }
}
console.log('PASS Poro shared assets and companion clips')
