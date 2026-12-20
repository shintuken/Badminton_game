import assert from 'node:assert/strict'
import {Match} from './dist/engine.mjs'
import {RALLY_PACE,DASH_BALANCE} from './dist/skill-balance.mjs'
assert.equal(RALLY_PACE.runSpeed,1.06)
assert.equal(RALLY_PACE.smashFlightSpeed,.90)
for(const id of [0,1,2,3,4])for(const i of [0,1]){
 const m=new Match([id,id]);m.phase='rally';const p=m.p[i];p.x=0;const dt=.1
 m.move(p,1,0,dt);const base=4.05+p.h.s[0]*.24
 assert(Math.abs(p.x-base*dt*1.06)<1e-8)
 p.x=0;m.dash(i,[1,0]);m.move(p,0,0,DASH_BALANCE.duration)
 assert(Math.abs(p.x-base*DASH_BALANCE.speedMultiplier*DASH_BALANCE.duration)<1e-8)
 for(const charge of [0,.5,1])for(const q of ['good','perfect'])for(const rage of [0,100]){
  const g=new Match([id,id],'duo','normal',()=>{},{rng:()=>.5});g.server=1-i;g.hit(1-i);const p=g.p[i]
  Object.assign(g.ball,{x:0,y:2,z:p.z});p.rage=rage
  g.launch(i,'smash',q,charge)
  let old=(.91+Math.hypot(g.ball.tx-g.ball.sx,g.ball.tz-g.ball.sz)*.033)*(q==='perfect'?.93:1)*(1-(p.h.s[1]-5)*.023)*(id===1?.88:1)/(1+.35*charge)*(q==='perfect'?.79:.89)
  old=Math.max(old,.57)/(id===1&&rage===100?1.35:1)
  assert(Math.abs(g.ball.duration-old/.9)<1e-8)
 }
}
console.log('PASS: run +6%, unchanged dash distance, smash -10% speed across 120 shots/5 heroes/2 sides')
