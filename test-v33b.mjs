import assert from 'node:assert/strict'
import {Match,AI_PROFILES,aiProfile,COURT_WIDTHS,flightPosition,ULT_BALANCE} from './dist/engine.mjs'
function incoming(id=0,i=0,opts={}){
 const ids=i?[1,id]:[id,1],m=new Match(ids,'duo','normal',()=>{},opts)
 m.server=1-i;m.hit(1-i);const p=m.p[i];Object.assign(m.ball,{x:p.x,z:p.z,y:2})
 return [m,p]
}
assert.equal(aiProfile('hard',{speed:100,reaction:-9,smash:NaN}).speed,1.5)
assert.equal(aiProfile('hard',{speed:100,reaction:-9,smash:NaN}).reaction,.03)
assert.equal(aiProfile('hard',{smash:NaN}).smash,AI_PROFILES.hard.smash)
for(const width of COURT_WIDTHS)for(const i of [0,1]){
 // Lyra: slow starts only on net crossing, not during cinematic.
 let [m,p]=incoming(0,i,{width});p.rage=100;m.hit(i,'ultimate')
 let other=m.p[1-i];m.presentationHold=true;m.update(.9);assert(!m.ball.frost.applied);m.presentationHold=false
 m.update(.1);assert(!m.ball.frost.applied);while(!m.ball.frost.applied)m.update(.01)
 assert.equal(other.frost,2.5);assert.equal(other.blind,0)
 other.x=0; m.move(other,1,0,.1);const slow=other.x;other.x=0;other.frost=0;m.move(other,1,0,.1);assert(Math.abs(slow/other.x-.75)<1e-8)
 other.frost=2.5;m.resetPoint();m.update(2);assert.equal(other.frost,.5);m.update(.5);assert.equal(other.frost,0)
 // Kael: legitimate max nộ Smash automatically fires, K does not.
 ;[m,p]=incoming(1,i,{width,rng:()=>.5});p.aim=[-1,0];m.hit(i,'smash',1);const normalDuration=m.ball.duration
 ;[m,p]=incoming(1,i,{width,rng:()=>.5});p.aim=[-1,0];p.rage=100;assert(!m.action(i,6));assert.equal(p.rage,100);assert(m.hit(i,'smash',1));assert(m.ball.kaelUltimate)
 assert(Math.abs(normalDuration/m.ball.duration-1.35)<1e-9);assert.equal(p.rage,0)
 other=m.p[1-i];Object.assign(m.ball,{x:other.x,z:other.z,y:2});other.recovery=0;assert(m.hit(1-i,'clear'));assert.equal(p.rage,40);assert.equal(m.holes.length,0)
 ;[m,p]=incoming(1,i,{width});p.rage=100;p.aim=[-1,0];m.hit(i,'smash',1)
 assert(m.ball.crater);assert.equal(m.holes.length,0);m.point(i);assert.equal(m.holes.length,1);assert.equal(p.rage,0)
 const h=m.holes[0];other=m.p[1-i];other.x=h.x-1.4;other.z=h.z;m.phase='rally';m.move(other,1,0,.8);assert(other.x<=h.x-h.radius+.001);assert.equal(h.radius,.75)
 other.x=h.x-1.4;other.z=h.z;other.dash=.19;other.burst=[1,0];m.move(other,1,0,.3);assert(other.x<=h.x-h.radius+.001)
 m.resetPoint();assert.equal(m.holes.length,1)
 function hitHere(x,charge,perfect,ult=false){
  m.phase='rally';m.ball={x:0,y:2,z:p.z,from:1-i};p.recovery=0;p.rage=ult?100:0;p.x=0;p.aim=[x,0];m.launch(i,'smash',perfect?'perfect':'good',charge);m.point(i)
 }
 hitHere(1,.99,true);assert.equal(m.holes.length,1)
 hitHere(1,1,false);assert.equal(m.holes.length,1)
 hitHere(1,0,true,true);assert.equal(m.holes.length,2)
 hitHere(0,1,true);assert.equal(m.holes.length,2)
 m.phase='setbreak';m.wait=0;m.update(.01);assert.equal(m.holes.length,0)
 // Titan: six seconds, normal model, +35% reach, +15% movement, one counter.
 ;[m,p]=incoming(3,i,{width});const base=m.reach(p);p.rage=100;m.hit(i,'ultimate');assert.equal(p.ult,6);assert(Math.abs(m.reach(p)/base-1.35)<1e-8)
 p.x=0;m.move(p,1,0,.1);const fast=p.x;p.x=0;p.ult=0;m.move(p,1,0,.1);assert(Math.abs(fast/p.x-1.15)<1e-8);p.ult=6
 function counter(){m.ball={type:'smash',from:1-i,x:p.x,z:p.z,y:2};p.recovery=0;m.hit(i,'clear');return m.ball}
 assert(counter().counter);assert(!p.counterReady);assert(!counter().counter)
 m.resetPoint();assert.equal(p.ult,6);m.update(2);assert.equal(p.ult,4);m.update(4);assert.equal(p.ult,0)
 // Zephyr: continuous turn at 55%, 30-degree target rotation, speed factor .85.
 ;[m,p]=incoming(2,i,{width,rng:()=>.5});p.rage=100;m.hit(i,'ultimate');let b=m.ball
 const old=flightPosition(b,.55);m.update(b.duration*.55);assert(b.turn.started);
 assert(Math.hypot(b.x-old.x,b.z-old.z)<1e-8)
 const w=b.turn,ax=w.oldX-w.x,az=w.oldZ-w.z,bx=b.tx-w.x,bz=b.tz-w.z
 assert(Math.abs(Math.acos((ax*bx+az*bz)/Math.hypot(ax,az)/Math.hypot(bx,bz))*180/Math.PI-30)<1e-6)
 const before=b.t;m.update(.05);assert(Math.abs((b.t-before)*b.duration/.05-.85)<1e-8)
 assert(Math.abs(b.tx)<=4.22*width&&Math.abs(b.tz)<=6.85&&b.tz*(i?1:-1)>0)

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
console.log('PASS V3.3b.1 all 3 widths / both sides: frost, Kael speed/refund/craters, Titan reach/speed/counter/timer, Zephyr trajectory, AI presets and custom shot weights')
