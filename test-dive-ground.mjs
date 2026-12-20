import assert from 'node:assert/strict'
import * as T from './dist/three.module.min.js'
import {loadGLB,loadRigCompanion,retargetDiveClip,loadGLBClips,cloneCompanionClip} from './dist/glb.mjs'
import {groundDive} from './dist/dive-ground.mjs'
import {readFile} from 'node:fs/promises'
globalThis.fetch=async u=>new Response(await readFile(new URL(u,import.meta.url)))
globalThis.Image=class{set src(v){queueMicrotask(()=>this.onload?.())}}
const bundle=await loadRigCompanion('./dist/models/dive_save_anims.glb')
const shared=await loadGLBClips('./dist/models/shared_anims.glb')
function minY(root){
 let y=Infinity
 root.traverse(o=>{if(o.isSkinnedMesh){o.computeBoundingBox();y=Math.min(y,o.boundingBox.clone().applyMatrix4(o.matrixWorld).min.y)}})
 return y
}
for(const name of ['lyra','kael','zephyr','titan','volt']){
 const g=await loadGLB('./dist/models/'+name+'.glb',{height:name==='titan'?1.76:1.68})
 const court=new T.Group(),hero=new T.Group();court.add(hero);hero.add(g.root)
 const run=g.clips.find(c=>c.name==='run')||cloneCompanionClip(shared.find(c=>c.name==='run'),g.rest['mixamorig:Hips'].p.y/.33)
 const mix=new T.AnimationMixer(g.root)
 let maxLift=0,maxGap=0
 for(const src of bundle.clips)for(const side of [0,1]){
  mix.stopAllAction();mix.clipAction(run).reset().play();mix.update(.21)
  hero.position.set(-3,0,side?-5:5);hero.rotation.set(.3,side?0:Math.PI,.4);hero.scale.set(1.1,.8,1.1)
  g.root.position.set(0,.12,.2);g.root.rotation.set(.4,0,0);court.updateMatrixWorld(true)
  mix.stopAllAction()
  const act=mix.clipAction(retargetDiveClip(src,bundle.rest,g)).reset().play()
  act.timeScale=0
  // Continuous sequential frames, as rendered in a live match; changing
  // parent pose and prior ground adjustment must not accumulate height.
  for(let n=0;n<45;n++){
   hero.position.x+=.02;hero.rotation.set(0,(side?0:Math.PI)-.4,0);hero.scale.setScalar(1)
   court.position.y=.015*Math.sin(n)
   g.root.position.set(0,.074,0);g.root.rotation.set(0,0,0);g.root.scale.setScalar(1)
   act.time=act.getClip().duration*(1/3+2/3*n/45);mix.update(1/60)
   const lift=groundDive(g.root)
   court.updateMatrixWorld(true)
   const gap=minY(g.root)-court.position.y-.074
   assert(gap>=-1e-5&&gap<.13, name+' '+src.name+' frame '+n+' gap '+gap)
   assert(lift<.20,name+' excessive ground lift '+lift)
   maxLift=Math.max(maxLift,lift);maxGap=Math.max(maxGap,gap)
  }
 }
 console.log(name,'max correction',maxLift.toFixed(3),'max gap',maxGap.toFixed(3))
}
console.log('PASS 2250 sequential live-like frames, all five rigs, both court sides')
