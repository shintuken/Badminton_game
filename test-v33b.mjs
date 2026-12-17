import assert from 'node:assert/strict'
import {Match,AI_PROFILES,aiProfile,COURT_WIDTHS} from './dist/engine.mjs'
function incoming(id=0,i=0,opts={}){
 const ids=i?[1,id]:[id,1],m=new Match(ids,'duo','normal',()=>{},opts)
 m.server=1-i;m.hit(1-i);const p=m.p[i];Object.assign(m.ball,{x:p.x,z:p.z,y:2})
 return [m,p]
}
assert.equal(aiProfile('hard',{speed:100,reaction:-9,smash:NaN}).speed,1.5)
assert.equal(aiProfile('hard',{speed:100,reaction:-9,smash:NaN}).reaction,.03)
assert.equal(aiProfile('hard',{smash:NaN}).smash,AI_PROFILES.hard.smash)
for(const width of COURT_WIDTHS)for(const i of [0,1]){
 // Lyra: local delayed glare starts after .4 seconds of live flight, not cut-in.
 let [m,p]=incoming(0,i,{width});p.rage=100;m.hit(i,'ultimate')
 m.presentationHold=true;m.update(.9);assert(!m.ball.glare.active);m.presentationHold=false
 m.update(.39);assert(!m.ball.glare.active);m.update(.01);assert(m.ball.glare.active);assert.equal(m.ball.glare.radius,1.65)
 // Kael: only max charge perfect or Ultimate; requires landing; persists across points, caps at 2 and clears on next set.
 ;[m,p]=incoming(1,i,{width});p.aim=[-1,0];m.hit(i,'smash',1)
 assert(m.ball.crater);assert.equal(m.holes.length,0);m.point(i);assert.equal(m.holes.length,1)
 const h=m.holes[0],other=m.p[1-i];other.x=h.x-1.4;other.z=h.z;m.phase='rally';m.move(other,1,0,.8);assert(other.x<=h.x-h.radius+.001)
 // Dash cannot tunnel through hole.
 other.x=h.x-1.4;other.z=h.z;other.dash=.19;other.burst=[1,0];m.move(other,1,0,.3);assert(other.x<=h.x-h.radius+.001)
 m.resetPoint();assert.equal(m.holes.length,1)
 function hitHere(x,charge,perfect,ult=false){
  m.phase='rally';m.ball={x:0,y:2,z:p.z,from:1-i};p.recovery=0;p.rage=100;p.x=0;p.aim=[x,0];m.launch(i,ult?'ultimate':'smash',perfect?'perfect':'good',charge);m.point(i)
 }
 hitHere(1,.99,true);assert.equal(m.holes.length,1)
 hitHere(1,1,false);assert.equal(m.holes.length,1)
 hitHere(1,0,true,true);assert.equal(m.holes.length,2)
 hitHere(0,1,true);assert.equal(m.holes.length,2)
 m.phase='setbreak';m.wait=0;m.update(.01);assert.equal(m.holes.length,0)
 // Titan: temporary scale counterpart and reach bonus, 5 seconds of live gameplay.
 ;[m,p]=incoming(3,i,{width});const base=m.reach(p);p.rage=100;m.hit(i,'ultimate');assert.equal(p.ult,5);assert(m.reach(p)>=base*1.6)
 m.resetPoint();assert.equal(p.ult,5);m.update(2);assert.equal(p.ult,3);m.update(3);assert.equal(p.ult,0)
 // Zephyr: movement unchanged; flight stalls then accelerates, no teleport.
 ;[m,p]=incoming(2,i,{width});p.rage=100;m.hit(i,'ultimate');let b=m.ball
 m.update(b.duration*.48);assert(b.tempo.started);const before=b.t;m.update(.13);assert(Math.abs(b.t-before)<1e-8);m.update(.13);assert(b.tempo.done);m.update(.05);assert(b.t-before>.05/b.duration)
}
function botShot(d,overrides,seed=.2){
 const m=new Match([0,1],'ai',d,()=>{},{ai:overrides,rng:()=>seed})
 m.hit(0);const p=m.p[1];p.x=2;p.z=-4;m.p[0].x=2;m.p[0].z=5;
 Object.assign(m.ball,{x:2,z:-4,y:2,t:.85});m.aiDelay=0;m.late=false;m.ai(0);return m.ball
}
for(const d of ['easy','normal']){
 let b=botShot(d,{smash:1,drop:0,cross:0,ultimate:0});assert.equal(b.type,'smash');assert.equal(b.tx,2)
}
let b=botShot('hard',{smash:1,drop:0,cross:1,ultimate:0});assert.equal(b.type,'smash');assert(b.tx< -4)
b=botShot('hard',{smash:1,drop:1,cross:1,ultimate:0});assert.equal(b.type,'drop')
b=botShot('hard',{smash:0,drop:0,cross:0,ultimate:0});assert.equal(b.type,'clear')
console.log('PASS V3.3b all 3 widths / both sides: local glare, craters collision/cap/reset, Titan reach/timer, Zephyr stall/resume, AI presets and custom shot weights')
