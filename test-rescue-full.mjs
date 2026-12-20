import assert from 'node:assert/strict'
import {RescueMatch} from './dist/rescue-engine.mjs'
import {Match,flightPosition} from './dist/engine.mjs'
import {makeDiveReview,DIVE_CASES,diveClipProgress,directionalDive} from './dist/dive-review.mjs'
import {readFile} from 'node:fs/promises'
import * as T from './dist/three.module.min.js'
import {loadGLB,loadGLBClips,cloneCompanionClip,attachRacket,trimClip} from './dist/glb.mjs'
globalThis.fetch=async u=>new Response(await readFile(new URL(u,import.meta.url)))
globalThis.Image=class{set src(v){queueMicrotask(()=>this.onload?.())}}
const fixture=(i,kind='eligible')=>{
 const events=[],m=new RescueMatch([4,4],'duo','normal',(...a)=>events.push(a))
 m.phase='rally';const p=m.p[i],z=i?-4:4;p.x=0;p.z=z
 const x=m.reach(p)+(kind==='near'?.1:kind==='far'?3.2:1.3)
 m.ball={from:1-i,type:'smash',sx:x,sz:z,sy:1.3,tx:x,tz:z,arc:.75,duration:2.8,t:.8,elapsed:2.24,curve:0}
 Object.assign(m.ball,flightPosition(m.ball,.8));return {m,p,events}
}
for(const i of [0,1]){
 const {m,p,events}=fixture(i);assert(m.dash(i,[1,0]));assert(m.press(i,4))
 for(let t=0;t<36;t++){if(t===6)m.release(i,4);m.update(1/120)}
 assert.equal(p.stats.dives,1);assert.equal(p.stats.perfect,0);assert.equal(m.ball.from,i);assert(diveClipProgress(p,m)>1/3);assert(events.some(e=>e[0]==='dive'));assert.equal(p.charges,0);assert(p.recovery>0);assert(!m.dash(i,[1,0]));assert(directionalDive(p.diveDir,i).name.includes('Dive_Save_'))
 const x=p.x;for(let t=0;t<30;t++)m.update(1/120);assert(p.x>=x);assert(p.stats.dives===1)
 for(const kind of ['far','wrong','noDash','lowStamina']){
  const {m,p}=fixture(i,kind)
  if(kind==='lowStamina')p.stamina=0
  if(kind!=='noDash')m.dash(i,kind==='wrong'?[-1,0]:[1,0])
  m.press(i,4);for(let t=0;t<36;t++){if(t===6)m.release(i,4);m.update(1/120)}
  assert.equal(p.stats.dives,0,kind)
 }
 const {m:regular,p:rp}=fixture(i,'near');regular.dash(i,[1,0]);regular.press(i,4)
 for(let t=0;t<30;t++){if(t===6)regular.release(i,4);regular.update(1/120)}
 assert.equal(rp.stats.dives,0);assert.equal(regular.ball.from,i)
}
for(const kind of Object.keys(DIVE_CASES))assert(makeDiveReview(kind) instanceof RescueMatch)
assert(!(new Match() instanceof RescueMatch))
const g=await loadGLB('./dist/models/volt.glb',{height:1.68})
const racket=attachRacket(g,{color:0xd088ff,rimColor:0xd088ff})
assert.equal(racket.parent,g.bones['mixamorig:RightHand'])
assert(Math.abs(racket.getWorldScale(new T.Vector3()).x-1)<1e-5)
const shared=await loadGLBClips('./dist/models/shared_anims.glb')
const clips=shared.map(c=>cloneCompanionClip(c,g.rest['mixamorig:Hips'].p.y/.33))
clips.push(trimClip(clips.find(c=>c.name==='pitch_baseball'),'smash',1.38,2.1))
for(const c of clips){
 const m=new T.AnimationMixer(g.root),action=m.clipAction(c).play()
 for(const f of [0,.25,.5,.75,.99]){
  m.setTime(c.duration*f);g.root.updateMatrixWorld(true)
  const box=new T.Box3();g.root.traverse(o=>{if(o.isSkinnedMesh){o.computeBoundingBox();box.union(o.boundingBox.clone().applyMatrix4(o.matrixWorld))}})
  const size=box.getSize(new T.Vector3());assert(size.length()<4.5&&size.y>.25&&Number.isFinite(size.y),c.name)
  assert(racket.getWorldPosition(new T.Vector3()).toArray().every(Number.isFinite))
 }
 m.stopAllAction()
}
console.log('PASS offline P1/P2 rescue, no auto rescue, misses, normal hits, shared Volt animations and racket')
