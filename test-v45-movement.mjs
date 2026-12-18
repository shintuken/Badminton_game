import assert from 'node:assert/strict'
import * as T from './dist/three.module.min.js'
import {readFile} from 'node:fs/promises'
import {motionState,updateMotion,gaitProgress,centerLocomotionClip,plantLeg} from './dist/movement-feel.mjs'
import {makeShuttle,shuttleVisualScale} from './dist/shuttle-feel.mjs'
import {CONTACT_FEEL as C,MOVEMENT_FEEL as F} from './dist/skill-balance.mjs'
import {loadGLBClips,cloneCompanionClip} from './dist/glb.mjs'
const near=(a,b,eps=1e-5)=>assert(Math.abs(a-b)<eps,`${a} != ${b}`)
for(const i of [0,1]){
 const s=motionState(),p={x:0,z:0,i},dt=1/60
 const tick=(x,z,allow=true,phase='rally',charge=0)=>{p.x+=x;p.z+=z;const before={...p};updateMotion(s,p,phase,dt,allow,charge);assert.deepEqual(p,before)}
 tick(0,0)
 for(let j=0;j<8;j++)tick(.08,0)
 assert(s.moving&&s.speed>.5);near(s.dirX,1);assert(gaitProgress(s)>0)
 tick(0,.08);assert(s.turn>.45&&s.dust)
 tick(0,-.08);assert(s.turn>.95&&!s.dust)
 for(let j=0;j<15;j++)tick(0,-.08)
 for(let j=0;j<3;j++)tick(0,0)
 assert(!s.moving&&s.brake>.8&&s.dust)
 const stride=s.phase
 for(let j=0;j<45;j++)tick(0,0,true,'rally',1)
 near(s.phase,stride);assert(s.speed<.01&&s.charge>.99&&!s.dust)
 tick(.5,0,false);assert(!s.moving&&!s.dust&&s.speed===0)
 tick(4,0);assert(!s.moving&&!s.dust)
 tick(.08,.08);near(s.dirX,Math.SQRT1_2);near(s.dirZ,Math.SQRT1_2)
 updateMotion(s,p,'rally',0);assert(s.moving)
 tick(0,0,true,'over');assert(!s.moving&&!s.dust)
}
const s=motionState(),p={x:0,z:0,i:0}
updateMotion(s,p,'rally',1/120)
for(let j=0;j<20;j++){
 if(j%2===0)p.z-=.08
 updateMotion(s,p,'rally',1/120)
 assert(s.moving&&!s.dust)
}
assert(C.shuttleScale<1.22&&C.serveScale<C.shuttleScale*.55)
near(shuttleVisualScale('serve',null),C.serveScale)
near(shuttleVisualScale('rally',{type:'serve',t:0,duration:.7}),C.serveScale)
near(shuttleVisualScale('rally',{type:'serve',t:C.serveReveal/.7,duration:.7}),C.shuttleScale)
near(shuttleVisualScale('rally',{type:'smash'}),C.shuttleScale)
const dims=new T.Box3().setFromObject(makeShuttle(),true).getSize(new T.Vector3())
assert(dims.y<.50)
// Read actual shipped GLB animation tracks; recenter on each model's own hips.
globalThis.fetch=async url=>new Response(await readFile(new URL(url,import.meta.url)))
const shared=await loadGLBClips('./dist/models/shared_anims.glb')
for(const hero of ['lyra','kael','zephyr','titan','volt']){
 const url='./dist/models/'+hero+'.glb',buf=await readFile(new URL(url,import.meta.url))
 const json=JSON.parse(buf.subarray(20,20+buf.readUInt32LE(12)).toString())
 const hip=json.nodes.find(n=>n.name==='mixamorig:Hips')
 assert(hip)
 const neutral=new T.Vector3(...(hip.translation||[0,0,0]))
 const local=await loadGLBClips(url)
 for(const name of ['walk','run']){
  const clip=local.find(c=>c.name===name)??cloneCompanionClip(shared.find(c=>c.name===name),neutral.y/.33)
  const src=clip.tracks.find(t=>t.name==='mixamorigHips.position')
  const out=centerLocomotionClip(clip,neutral),v=out.tracks.find(t=>t.name===src.name).values
  assert.notEqual(out,clip)
  for(let j=0;j<v.length;j+=3){
   assert(Math.abs(v[j]-neutral.x)<=F.hipSway+1e-5)
   assert(Math.abs(v[j+2]-neutral.z)<=F.hipSway+1e-5)
   near(v[j+1],src.values[j+1])
  }
 }
}
const root=new T.Group(),upper=new T.Bone(),knee=new T.Bone(),foot=new T.Bone()
root.add(upper);upper.add(knee);knee.add(foot)
upper.position.y=1;knee.position.set(0,-.45,.12);foot.position.set(0,-.45,-.12)
root.updateMatrixWorld(true)
const pre=foot.getWorldPosition(new T.Vector3()),target=pre.clone().add(new T.Vector3(.08,0,.02))
assert(plantLeg(upper,knee,foot,target))
assert(foot.getWorldPosition(new T.Vector3()).distanceTo(target)<.001)
near(root.position.length(),0)
console.log('PASS V4.5: stationary / 90° / 180° / diagonal / 120 FPS / dash & teleport reset / charge / serve size / 5 hero clip anchors / bounded foot IK')
