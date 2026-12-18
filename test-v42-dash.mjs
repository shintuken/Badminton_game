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
const layer=new T.Group(),model=new T.Group(),root=new T.Group()
layer.add(model);model.add(root);model.userData.rig={root}
const geometry=new T.BoxGeometry(),sourceMat=new T.MeshBasicMaterial()
const bone=new T.Bone(),skin=new T.SkinnedMesh(geometry,sourceMat)
skin.add(bone);root.add(skin);skin.bind(new T.Skeleton([bone]));bone.position.x=.5
const ghost=cloneDashPose(model,layer,F.color,.3)
const cloned=ghost.children[0]
assert(cloned.isSkinnedMesh);assert.equal(cloned.geometry,geometry)
assert.notEqual(cloned.skeleton.bones[0],bone)
assert.equal(cloned.skeleton.bones[0].matrixWorld.elements[12],.5)
bone.position.x=2;model.updateWorldMatrix(true,true)
assert.equal(cloned.skeleton.bones[0].matrixWorld.elements[12],.5)
disposeDashPose(ghost)
const fx=new DashFeel(layer),p={x:0,z:4,burst:[1,0]}
fx.start(0,{x:0,z:4,direction:[1,0]},p,false,false);assert.equal(fx.effects.length,0)
fx.start(0,{x:0,z:4,direction:[1,0]},p,true,true)
assert(fx.effects.length>0)
for(let n=0;n<60;n++){p.x=Math.min(1,n/6);fx.frame(1/60,[model,model],[p,p],true,true)}
assert.equal(fx.effects.length,0);assert.equal(fx.states[0],null)
fx.start(0,{},p,true,false);fx.frame(1/60,[model,model],[p,p],false,true);assert.equal(fx.effects.length,0)
console.log('PASS V4.2 dash feel: 5 heroes, unchanged distance, event, pose, ghost skeleton and cleanup')
