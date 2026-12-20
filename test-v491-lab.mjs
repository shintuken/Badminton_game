import assert from 'node:assert/strict';
import {LabMatch} from './dist/lab-engine.mjs';
import {labProfile,LAB_BALANCE} from './dist/lab-balance.mjs';
import {Match} from './dist/engine.mjs';
const fixture=(m,i=0,x=0,z=4,y=1)=>{m.phase='rally';const p=m.p[i];p.x=0;p.z=z*(i?-1:1);m.ball={from:1-i,type:'clear',x,z:p.z,y,sx:x,sz:-p.z,sy:1.5,tx:x,tz:p.z,arc:2,duration:2,t:.8,elapsed:1.6};return p;};
assert.equal(labProfile({diveExtraReach:99}).diveExtraReach,1.5);
assert.equal(labProfile({nearNetRange:NaN}).nearNetRange,LAB_BALANCE.nearNetRange);
for(let i=0;i<2;i++){
 let m=new LabMatch([0,1]);let p=fixture(m,i,m.reach(m.p[i])+.18,4,.7);
 assert.equal(m.hit(i,'clear',0,false),false,'no lunge while stationary');
 p.moving=true;p.dx=-1;p.dz=0;assert.equal(m.hit(i,'clear',0,false),false,'no lunge wrong direction');
 p.dx=1;assert.ok(m.hit(i,'smash',1,false));assert.equal(p.stats.lunges,1);assert.equal(p.stats.dives,0);assert.equal(m.ball.type,'clear');assert.equal(m.ball.charge,0);assert.equal(p.stats.perfect,0);assert.equal(p.charges,1);
 assert.ok(p.recovery>=.3);assert.equal(m.dash(i,[1,0]),false);
 m=new LabMatch([0,1], 'duo',undefined,()=>{},{lab:{lungeExtraReach:0}});p=fixture(m,i,m.reach(m.p[i])+.15,4,.7);p.moving=true;p.dx=1;assert.equal(m.hit(i,'clear',0,false),false);
 m=new LabMatch([0,1]);p=fixture(m,i,m.reach(m.p[i])+.5,4,.7);assert.ok(m.dash(i,[1,0]));assert.ok(m.hit(i,'clear',0,false));assert.equal(p.stats.dives,1);assert.equal(p.stats.lunges,0);
 m=new LabMatch([0,1],'duo',undefined,()=>{},{lab:{netRange:3,netChargeLimit:.4}});p=fixture(m,i,0,2.5,1.2);assert.ok(m.action(i,4,.3));assert.equal(m.ball.type,'net');
}
let m=new LabMatch([1,0]);fixture(m,0,0,1.6,2.1);m.p[0].rage=100;assert.ok(m.action(0,5,1));assert.ok(m.ball.kaelUltimate);assert.ok(m.ball.duration>=m.lab.nearNetUltimateMinFlight);assert.ok(m.ball.duration<m.lab.nearNetMinFlight);
let old=new Match();fixture(old,0,0,2.5,1.2);assert.equal(old.shotType(old.p[0],4,.3),'clear');
let results=[];
for(let j=0;j<15;j++){
 let seed=17+j;const rng=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
 const profiles=j<5?['easy','easy']:j<10?['normal','normal']:['hard','hard'];
 m=new LabMatch([j%5,(j+1)%5],'spectate',profiles,()=>{},{rng,width:[1.35,1.45,1.5][j%3]});
 for(let n=0;n<120*1200&&m.phase!=='over';n++)m.update(1/120);
 assert.equal(m.phase,'over','AI match finishes '+j);assert.ok(m.p.every(p=>p.stats.hits>0));assert.ok(m.history.every(h=>h.includes(8)));
 results.push({profiles,sets:m.history,rally:m.maxRally});
}
console.log('PASS V4.9.1: validated config, mirrored lunge/dive, Kael ultimate window, 15 AI BO3',JSON.stringify(results));
