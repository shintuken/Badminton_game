import assert from 'node:assert/strict'
import * as T from './dist/three.module.min.js'
import {smashProfile,smashMotion,strokeImpact} from './dist/shot-feel.mjs'
import {SmashFeel,racketPoints} from './dist/smash-feel.mjs'
import {loadGLB,attachRacket,loadGLBClips,trimClip,cloneCompanionClip} from './dist/glb.mjs'
import {readFile} from 'node:fs/promises'
for(const [type,charge,perfect,ult,tier,freeze] of [
 ['smash',0,false,false,'normal',.04],['smash',.949,false,false,'normal',.04],
 ['smash',.95,false,false,'max',.07],['smash',0,true,false,'perfect',.095],
 ['smash',1,true,true,'ultimate',.11],['ultimate',0,false,false,'ultimate',.11]
]){
 assert.equal(smashProfile(type,charge,perfect,ult).tier,tier)
 assert.equal(strokeImpact(type,charge,perfect,ult).freeze,freeze)
}
assert.equal(smashProfile('clear',1,true),null)
assert(smashMotion(0,1,true).progress<smashMotion(0).progress)
assert(smashMotion(0,1,true).crouch>smashMotion(0,0,true).crouch)
assert.equal(smashMotion(.34).progress,.67)
const layer=new T.Group(),fx=new SmashFeel(layer)
const prevFetch=globalThis.fetch,prevImage=globalThis.Image
globalThis.fetch=async url=>new Response(await readFile(new URL(url,import.meta.url)))
globalThis.Image=class {set src(url){this.onerror()}}
try{
 const body=await loadGLBClips('./dist/models/shared_anims.glb')
 for(const [i,name] of ['lyra','kael','zephyr','titan','volt'].entries()){
  const g=await loadGLB('./dist/models/'+name+'.glb',{height:1.68})
  const hero=new T.Group();layer.add(hero);hero.add(g.root);hero.userData.glb=g
  // Volt's existing embedded racket is not replaced in production.
  if(name!=='volt')g.racket=attachRacket(g)
  const base=g.clips.find(c=>c.name==='pitch_baseball')||cloneCompanionClip(body.find(c=>c.name==='pitch_baseball'),(g.rest['mixamorig:Hips']?.p.y||.366)/.33)
  const clip=trimClip(base,'smash',1.38,2.10),mixer=new T.AnimationMixer(g.root)
  const act=mixer.clipAction(clip).play()
  for(const z of [-4,4]){
   hero.position.set(2,0,z);hero.rotation.y=z>0?Math.PI:0
   layer.position.set(.2,.04,-.3)
   act.time=clip.duration*smashMotion(0,.8,true).progress;mixer.update(0)
   const before=racketPoints(layer,hero)
   const b={sx:2.1,sy:1.7,sz:z,tx:-2,tz:-z,from:0}
   fx.start(0,{type:'smash',charge:1,q:'perfect'},b,0x55ff99,true,false,before)
   assert.deepEqual(fx.effects[0].mesh.position.toArray(),[2.1,1.7,z])
   let ribbons=0
   for(let t=0;t<.34;t+=1/60){
    act.time=clip.duration*smashMotion(t).progress;mixer.update(0)
    fx.frame(1/60,[hero,hero],[],true,true,()=>0,false)
    ribbons=Math.max(ribbons,fx.effects.filter(e=>e.mesh.geometry.type==='BufferGeometry').length)
    if(before){
     const points=racketPoints(layer,hero)
     const expected=g.racket.localToWorld(new T.Vector3(0,.59,0))
     assert(layer.localToWorld(points[1]).distanceTo(expected)<1e-6)
    }
   }
   if(before)assert(ribbons>0,name+' missing racket trail')
   for(let n=0;n<30;n++)fx.frame(1/60,[hero,hero],[],true,true,()=>0,false)
   assert.equal(fx.effects.length,0)
   fx.start(0,{type:'smash'},b,0xffffff,true,true)
   fx.frame(1/60,[hero,hero],[],false,true,()=>0,true)
   assert.equal(fx.effects.length,0)
  }
  layer.remove(hero);console.log('PASS Smash pose and court coordinates:',name)
 }
}finally{globalThis.fetch=prevFetch;globalThis.Image=prevImage}
console.log('PASS V4.3: tiers, pose phases, real racket trail, localized effects and cleanup')
