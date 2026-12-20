import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import * as T from './dist/three.module.min.js'
import {loadGLB,loadRigCompanion,retargetDiveClip} from './dist/glb.mjs'
import {makeDiveReview,diveReviewInput,DIVE_CASES,DIVE_DIRECTIONS,directionalDive} from './dist/dive-review.mjs'
// Headless mesh/skeleton verification (not a WebGL screenshot).
globalThis.fetch=async url=>new Response(await readFile(new URL(url,import.meta.url)))
globalThis.Image=class{set src(value){queueMicrotask(()=>this.onload?.())}}
const bundle=await loadRigCompanion('./dist/models/dive_save_anims.glb')
assert.equal(bundle.clips.length,5)
assert.deepEqual(bundle.clips.map(c=>c.name),DIVE_DIRECTIONS)
const names=['lyra','kael','zephyr','titan','volt']
for(let hero=0;hero<5;hero++){
 const name=names[hero],g=await loadGLB('./dist/models/'+name+'.glb',{height:hero===3?1.76:hero===0?1.66:1.68})
 const srcNames=Object.keys(bundle.rest).filter(n=>n.startsWith('mixamorig'))
 const targetNames=Object.keys(g.rest).map(T.PropertyBinding.sanitizeNodeName)
 assert.equal(srcNames.length,65)
 assert(srcNames.every(n=>targetNames.includes(n)),name)
 let min=Infinity,max=-Infinity,maxHeight=0
 for(const original of bundle.clips){
  const c=retargetDiveClip(original,bundle.rest,g)
  assert.equal(c.tracks.length,195)
  assert(Math.abs(c.duration-1.4)<.001)
  assert(c.tracks.every(t=>Array.from(t.values).every(Number.isFinite)))
  for(const track of c.tracks.filter(t=>t.name.endsWith('.position')&&t.name!=='mixamorigHips.position')){
   const bone=Object.keys(g.rest).find(n=>T.PropertyBinding.sanitizeNodeName(n)===track.name.split('.')[0])
   assert(track.values.slice(0,3).every((v,i)=>Math.abs(v-g.rest[bone].p.toArray()[i])<1e-6))
  }
  const mix=new T.AnimationMixer(g.root),act=mix.clipAction(c);act.setLoop(T.LoopOnce,1);act.clampWhenFinished=true;act.play()
  for(const time of [0,.1333,.30,.4667,.7333,.9,1.1,1.399]){
   mix.setTime(time);g.root.updateMatrixWorld(true)
   const bounds=new T.Box3()
   g.root.traverse(o=>{if(o.isSkinnedMesh){o.computeBoundingBox();bounds.union(o.boundingBox.clone().applyMatrix4(o.matrixWorld))}})
   assert(!bounds.isEmpty()&&Number.isFinite(bounds.min.y)&&Number.isFinite(bounds.max.y))
   const size=bounds.getSize(new T.Vector3())
   assert(size.length()<4.5,'exploded mesh '+name+' '+c.name)
   min=Math.min(min,bounds.min.y);max=Math.max(max,bounds.min.y);maxHeight=Math.max(maxHeight,size.y)
  }
  mix.stopAllAction()
 }
 for(const kind of Object.keys(DIVE_CASES)){
  const m=makeDiveReview(kind,()=>{},{hero});m.review.auto=true
  for(let i=0;i<36;i++)m.update(1/120,diveReviewInput(m,1/120))
  const p=m.p[0],sc=DIVE_CASES[kind]
  assert.equal(p.stats.dives,sc.miss||sc.lunge?0:1,name+' '+kind)
  assert.equal(p.stats.lunges,sc.lunge?1:0)
  if(p.stats.dives)assert(DIVE_DIRECTIONS.includes(directionalDive(p.diveDir).name))
 }
 console.log(name,'65/65 joints, 5/5 clips, sampled bounds minY',min.toFixed(3),'maxMinY',max.toFixed(3),'max height',maxHeight.toFixed(3))
}
console.log('PASS: 25 retargeted clips, 35 rescue scenarios, bind proportions, mesh bounds')
