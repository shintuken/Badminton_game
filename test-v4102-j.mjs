import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {Match,COURT_WIDTHS,CHARGE_MAX,flightPosition} from './dist/engine.mjs'
import {LabMatch} from './dist/lab-engine.mjs'
const make=(kind,mode,width,i,z,y=2)=>{
 const m=kind==='lab'?new LabMatch([0,1],'duo',undefined,()=>{},{width,rng:()=>.5}):new Match([0,1],mode,'normal',()=>{},{width,rng:()=>.5});
 m.server=1-i;m.hit(1-i); const p=m.p[i];p.z=z*(i?-1:1); Object.assign(m.ball,{x:p.x,z:p.z,y}); return [m,p];
};
let trials=0;
for(const mode of ['duo','ai','training','lab'])for(const width of COURT_WIDTHS)for(const i of [0,1])for(const z of [1,3.5,6.5]){
 let prev=0;
 for(const charge of [0,.1,.25,.26,.35,.5,.6,.8,1]){
  const [m,p]=make(mode==='lab'?'lab':'main',mode,width,i,z);
  assert(m.press(i,4));p.chargeInput.age=charge*CHARGE_MAX;
  const preview=m.preview(i);m.release(i,4);m.tickInput(i,.01);
  const b=m.ball,depth=Math.abs(b.tz);
  assert.equal(b.from,i);assert.equal(b.type,charge<=.25?(z<2.2?'net':'drop'):'clear');
  assert(Math.abs(b.tz-preview.z)<1e-8);assert(depth>=prev);prev=depth;
  if(charge<=.25)assert(depth<=1.41);if(charge===.6)assert(Math.abs(depth-3.8)<1e-8);if(charge===1)assert(depth>=6.7);
  const cross=Math.abs(b.sz)/(Math.abs(b.sz)+depth);assert(flightPosition(b,cross).y>=1.72-1e-8);
  assert(b.tz*(i?1:-1)>0 && depth<=6.75);
  trials++;
 }
}
for(const i of [0,1]){
 const [m,p]=make('main','duo',1.45,i,5);m.ball.x=9;
 assert(!m.action(i,4,.08));assert(p.pending.jStroke);m.ball.x=p.x;assert(m.hit(i,m.shotType(p,4,.08),.08,false,p.pending.jStroke));assert.equal(m.ball.type,'drop');assert(Math.abs(m.ball.tz)<1.4);
 const [a]=make('main','duo',1.45,i,5);assert(a.action(i,5,1));assert.equal(a.ball.type,'smash');
 const [b]=make('main','duo',1.45,i,5);assert(b.hit(i,'clear',0));assert(Math.abs(b.ball.tz)>5); // bot/rescue path untouched
}
const html=await readFile('dist/index.html','utf8');
for(const id of ['createRoom','joinRoom']){
 const form=html.match(new RegExp('<form id="'+id+'">([\\s\\S]*?)</form>'))?.[1];assert(form);
 assert(!/password|mật khẩu|\bpass\b/i.test(form));assert.equal((form.match(/<input\b/g)||[]).length,id==='joinRoom'?1:0);
}
console.log('PASS V4.10.2:',trials,'J depth/preview/trajectory cases; buffer both sides; separate K; code-only room forms');
