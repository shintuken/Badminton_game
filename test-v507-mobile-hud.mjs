import assert from 'node:assert/strict';
import {HUD_CONFIG,HUD_RECEIPT,hudBox} from './dist/mobile-hud-config.mjs';
import * as T from './dist/three.module.min.js';
assert.equal(HUD_RECEIPT.id,'3cb2ee2c-3c92-4938-8a08-ecb900a90799');
assert.equal(HUD_CONFIG.cameraScale,1.31);
for(const [w,h] of [[844,390],[667,320],[932,430],[740,360],[750,370],[1000,450]]){
 const b=HUD_CONFIG.controls.map((_,i)=>hudBox(i,w,h));
 for(const [i,v] of b.entries()){
  assert(v.x-v.width/2>=0&&v.x+v.width/2<=w);
  assert(v.y-v.height/2>=0&&v.y+v.height/2<=h);
  if(i<5||i===6)assert(v.width>=44&&v.height>=44);
 }
 for(let i=0;i<5;i++)for(let j=i+1;j<5;j++)assert(Math.hypot(b[i].x-b[j].x,b[i].y-b[j].y)>=(b[i].width+b[j].width)/2-1,'button collision');
 assert(b[5].x+b[5].width/2<=b[6].x-b[6].width/2,'score/menu collision');
 for(const side of [-1,1]){
  const c=new T.PerspectiveCamera(42,w/h,.1,140);c.position.set(.7,13.5,19.3);c.lookAt(0,.1,.6*side);c.zoom=Math.min(HUD_CONFIG.cameraScale,w/h/1.35);c.updateProjectionMatrix();c.updateMatrixWorld();
  for(const x of [-6.65,6.65])for(const z of [-6.7,6.7]){const v=new T.Vector3(x,0,z).project(c);assert(Math.abs(v.x)<1&&Math.abs(v.y)<1,'court crop')}
 }
}
console.log('PASS owner receipt, safe layout, 44px targets, action/menu separation, near/far court bounds on 6 landscape viewports');
