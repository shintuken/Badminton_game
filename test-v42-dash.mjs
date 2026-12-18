import assert from 'node:assert/strict'
import * as T from './dist/three.module.min.js'
import {Match} from './dist/engine.mjs'
import {DASH_BALANCE as D,DASH_FEEL as F} from './dist/skill-balance.mjs'
import {dashPose,cloneDashPose,disposeDashPose,DashFeel} from './dist/dash-feel.mjs'
assert(dashPose(0).stretch>1 && dashPose(0).squash<1)
assert(dashPose(D.duration).stretch<1 && dashPose(D.duration).squash>1)
assert.deepEqual(dashPose(D.duration+F.recoverTime),{stretch:1,squash:1,lean:0})
for(let id=0;id<5;id++){
 const events=[],m=new Match([id,1],'duo','normal',(...e)=>events.push(e))
 assert(!m.dash(0,[1,0]));m.phase='rally'
 const p=m.p[0];p.x=1;p.z=4
 assert(m.dash(0,[1,1]));assert(!m.dash(0,[0,1]))
 assert.deepEqual(events.filter(e=>e[0]==='dash'),[['dash',0,{x:1,z:4,direction:[1,1]}]])
 const expected=(4.05+p.h.s[0]*.24)*D.speedMultiplier*D.duration
 m.move(p,0,0,D.duration)
 assert(Math.abs(Math.hypot(p.x-1,p.z-4)-expected)<1e-8)
}
// Regression: sample actual GPU-equivalent vertices, not just bone matrices.
import {readFile} from 'node:fs/promises'
import {loadGLB,attachRacket} from './dist/glb.mjs'
const layer=new T.Group(),model=new T.Group(),root=new T.Group()
layer.add(model);model.add(root);model.userData.rig={root}
root.add(new T.Mesh(new T.BoxGeometry(),new T.MeshBasicMaterial()))
const prevFetch=globalThis.fetch,prevImage=globalThis.Image
globalThis.fetch=async url=>new Response(await readFile(new URL(url,import.meta.url)))
globalThis.Image=class {set src(url){this.onerror()}}
let checks=0,maxError=0
try{
 for(const [id,name] of ['lyra','kael','zephyr','titan','volt'].entries()){
  const glb=await loadGLB('./dist/models/'+name+'.glb',{height:1.68})
  attachRacket(glb)
  const hero=new T.Group();layer.add(hero);hero.add(glb.root);hero.userData.glb=glb
  const meshes=[];glb.root.traverseVisible(o=>{if(o.isMesh)meshes.push(o)})
  assert(meshes.some(o=>o.isSkinnedMesh))
  const mixer=new T.AnimationMixer(glb.root),clip=glb.clips.find(c=>/run|walk|idle/i.test(c.name))||glb.clips[0]
  if(clip)mixer.clipAction(clip).play()
  for(const side of [-1,1])for(let d=0;d<8;d++){
   const angle=d*Math.PI/4
   layer.position.set(.18,-.02,.07)
   hero.position.set(2.3+Math.cos(angle),0,side*4+Math.sin(angle))
   hero.rotation.set(.12*Math.sin(angle),angle,-.15*Math.cos(angle))
   hero.scale.set(1.16,.86,1.03);mixer.update(.037)
   const ghost=cloneDashPose(hero,layer,F.color,.3);layer.add(ghost);layer.updateMatrixWorld(true)
   assert.equal(ghost.children.length,meshes.length)
   const stored=[]
   meshes.forEach((mesh,i)=>{
    const clone=ghost.children[i],n=mesh.geometry.attributes.position.count
    assert(!clone.isSkinnedMesh)
    for(const j of [0,Math.floor(n/3),Math.floor(n/2),n-1]){
     const want=mesh.getVertexPosition(j,new T.Vector3()).applyMatrix4(mesh.matrixWorld)
     const got=clone.getVertexPosition(j,new T.Vector3()).applyMatrix4(clone.matrixWorld)
     const error=want.distanceTo(got);maxError=Math.max(error,maxError)
     assert(error<.0001,name+' world-space mismatch '+error);checks++
     stored.push([clone,j,got.clone()])
    }
   })
   // Source advances; ghost remains where the source was actually rendered.
   hero.position.x+=1.4;hero.position.z+=.8;mixer.update(.11)
   layer.position.x+=.21;layer.updateMatrixWorld(true)
   for(const [clone,j,old] of stored){
    const now=clone.getVertexPosition(j,new T.Vector3()).applyMatrix4(clone.matrixWorld)
    assert(now.distanceTo(old.add(new T.Vector3(.21,0,0)))<.0001)
   }
   layer.remove(ghost);disposeDashPose(ghost)
  }
  layer.remove(hero)
 }
}finally{globalThis.fetch=prevFetch;globalThis.Image=prevImage}
console.log('PASS real GLB: 5 heroes × 8 directions × both sides; '+checks+' vertex checks, max error '+maxError)
const fx=new DashFeel(layer),p={x:0,z:4,burst:[1,0]}
fx.start(0,{x:0,z:4,direction:[1,0]},p,false,false);assert.equal(fx.effects.length,0)
fx.start(0,{x:0,z:4,direction:[1,0]},p,true,true)
assert(fx.effects.length>0)
for(let n=0;n<60;n++){p.x=Math.min(1,n/6);model.position.set(p.x,0,p.z);fx.frame(1/60,[model,model],[p,p],true,true)}
assert.equal(fx.effects.length,0);assert.equal(fx.states[0],null)
fx.start(0,{},p,true,false);fx.frame(1/60,[model,model],[p,p],false,true);assert.equal(fx.effects.length,0)
// Blocked dash: no pile of duplicate silhouettes at a stationary position.
fx.start(0,{},p,true,true)
for(let n=0;n<8;n++)fx.frame(1/60,[model,model],[p,p],true,true)
assert.equal(fx.states[0].samples,1)
fx.clear()
console.log('PASS V4.2.1 dash: unchanged distance, event, pose, actual trail and cleanup')
