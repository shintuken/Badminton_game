import assert from 'node:assert/strict'
import {Match,TARGET,COURT_WIDTHS,heroes} from './dist/engine.mjs'
import {MatchFlow,FINISH,INTRO,ROUND_TIME,START_TIME,reactionClip} from './dist/flow.mjs'
import {Replay} from './dist/replay.mjs'
import {buildArena3D,PORO_SEATS} from './dist/arena3d.mjs'

import {FLOW_BALANCE,DASH_BALANCE,VFX_BALANCE} from './dist/skill-balance.mjs'
import {strokeImpact} from './dist/shot-feel.mjs'

assert.deepEqual(FLOW_BALANCE,{loadingDuration:2,roundBannerTime:1.5,startBannerTime:.8,celebrationDuration:4})
assert.deepEqual(DASH_BALANCE,{maxCharges:1,cooldown:2.5,duration:.12,speedMultiplier:2.2})
assert.deepEqual(VFX_BALANCE,{hitStopLight:.025,hitStopCharge:.042,hitStopStrong:.072,hitStopPerfect:.095,shakeSmash:.22,shakePerfect:.3,shakeCharge:.1,smashTrailSpan:.56})
assert.deepEqual([ROUND_TIME,START_TIME,INTRO,FINISH],[1.5,.8,2.3,4])
for(const [type,charge,perfect,ultimate,counter,freeze,shake] of [
 ['serve',0,false,false,false,0,0],
 ['drop',0,false,false,false,.025,0],
 ['net',0,true,false,false,.042,0],
 ['drive',.45,false,false,false,.042,.1],
 ['smash',0,false,false,false,.072,.22],
 ['ultimate',0,true,true,false,.095,.3],
 ['clear',0,false,false,true,.072,.22],
]){
 const impact=strokeImpact(type,charge,perfect,ultimate,counter)
 assert.equal(impact.freeze,freeze);assert.equal(impact.shake,shake)
}

for(const enabled of [true,false]) {
 const flow=new MatchFlow()
 const tape=new Replay()
 const m=new Match([0,1],'duo','normal',(type,i)=>{
  if(type==='serve')tape.frames=[]
  if(type==='set'||type==='over')tape.finish(m)
  flow.scored(type,i,enabled)
 })
 flow.intro(m)
 for(const [round,winner] of [0,1,0].entries()){
  assert.equal(m.set,round+1)
  assert.equal(flow.stage,'round')
  const before=JSON.stringify(m)
  m.update(.5);assert(!m.hit(m.server))
  assert.equal(JSON.stringify(m),before)
  m.paused=true;flow.tick(m,2);assert.equal(flow.time,0);m.paused=false
  flow.tick(m,ROUND_TIME-.01);assert.equal(flow.stage,'round')
  flow.tick(m,.01);assert.equal(flow.stage,'start');assert(!m.hit(m.server))
  flow.tick(m,START_TIME-.01);assert.equal(flow.stage,'start')
  flow.tick(m,.011);assert.equal(flow.stage,'live')
  assert(m.hit(m.server));m.rally=12;m.ball.ultimate=true;m.point(winner)
  assert.equal(flow.stage,'live')
  m.update(1.3);m.p[winner].score=TARGET-1
  assert.equal(tape.clip.length,round?2:0)
  assert(m.hit(m.server));tape.record(m);m.update(.1);m.point(winner)
  assert.equal(flow.stage,enabled?'replay':'pending')
  assert.equal(tape.clip.length,2)
  if(enabled){
   assert(tape.start());tape.sample(.01);assert.equal(tape.rate,.32)
   tape.playing=false;flow.endReplay();assert.equal(flow.stage,'pending')
  }
  assert.equal(flow.winner,winner)
  flow.celebrate()
  if((round===2)===enabled){
   assert(flow.skipCelebration(m))
   assert(!flow.skipCelebration(m))
  }else{
   flow.tick(m,FINISH-.01);assert.equal(flow.stage,'celebration')
   flow.tick(m,.02)
  }
  if(round<2)assert.deepEqual(m.p.map(p=>p.score),[0,0])
 }
 assert.equal(flow.stage,'result');assert.equal(m.phase,'over')
}
console.log('PASS V3.5 balance, hit-stop, BO3 intros, ordinary points, set and match replays, timed and skipped celebrations')
const tape=new Replay(),m=new Match()
m.hit(0)
for(let i=0;i<=10;i++){
 m.time=i/10;m.ball.x=i
 tape.record(m)
}
tape.finish(m)
const snapshot=JSON.stringify(tape.clip)
assert(tape.start())
const pose=tape.sample(.05)
assert.equal(tape.rate,.6);assert(Math.abs(pose.ball.x-.3)<1e-8)
while(tape.cursor<.65)tape.sample(.01)
assert.equal(tape.rate,.32)
while(!tape.done)tape.sample(.01)
assert.equal(JSON.stringify(tape.clip),snapshot)
assert.equal(reactionClip(['Idle','Hero|Sing_03'],true),'Hero|Sing_03')
assert.equal(reactionClip(['cry','DEFEAT_03'],false),'DEFEAT_03')
assert.equal(reactionClip(['idle'],true),undefined)
console.log('PASS V3.4 slow approach, impact, interpolation, immutable tape and reaction clips')

const stadium=buildArena3D({software:true})
assert.equal(stadium.group.children.length,4)
assert.deepEqual(stadium.group.scale.toArray(),[1,1,1])
assert.equal(PORO_SEATS.length,28)
for(let venue=0;venue<4;venue++){
 for(const width of COURT_WIDTHS){
  stadium.layout(venue,width)
  stadium.update(1,.016)
  assert.deepEqual(stadium.group.children.filter(node=>node.visible),[stadium.group.children[venue]])
  const courtHalfX=3.725*1.45*width
  const positions=PORO_SEATS.map(({side,block,row,col})=>{
   const {x,y,z}=stadium.getSeatPosition(side,block,row,col,width)
   assert([x,y,z].every(Number.isFinite))
   assert(x*side>courtHalfX&&y>0)
   assert(block===0?z>=1.55&&z<=7.65:z<=-1.55&&z>=-7.65)
   return {x,y,z}
  })
  for(const [i,a] of positions.entries())for(const b of positions.slice(i+1)){
   assert(Math.hypot(a.x-b.x,a.z-b.z)>.9)
  }
 }
}
for(const [id,hero] of heroes.entries()){
 const review=new Match([id,1],'duo')
 review.server=1
 assert(review.hit(1))
 const attacker=review.p[0]
 attacker.rage=100
 Object.assign(review.ball,{x:attacker.x+review.reach(attacker)*.28,y:2.4,z:attacker.z-.36})
 assert(review.hit(0,id===1?'smash':'ultimate')&&review.ball.ultimate,hero.name)
}
console.log('PASS V3.6 venue layouts, 28 spectator seats across all court widths, and all five review ultimates')
