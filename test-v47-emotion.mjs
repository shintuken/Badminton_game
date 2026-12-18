import assert from 'node:assert/strict'
import {Match,TARGET} from './dist/engine.mjs'
import {MatchFlow,FINISH} from './dist/flow.mjs'
import {emotionState,emotionPose,emotionClip} from './dist/emotion-feel.mjs'
const m=new Match([0,1],'duo'),f=new MatchFlow()
m.hit(0);m.update(5)
assert.equal(m.phase,'point')
const original=JSON.stringify(m)
assert.equal(emotionState(m,f,false,0).kind,'win')
assert.equal(emotionState(m,f,false,1).kind,'loss')
assert.equal(emotionState(m,f,true,0),null)
assert.equal(JSON.stringify(m),original)
m.update(1.25);assert.equal(m.phase,'serve');assert.equal(emotionState(m,f,false,0),null)
m.p[0].score=TARGET-1;assert.equal(emotionState(m,f,false,1).kind,'tension')
m.hit(0);m.update(5);assert.equal(m.phase,'setbreak');f.scored('set',0,false);f.celebrate()
f.tick(m,FINISH/2);assert.equal(emotionState(m,f,false,0).tier,'set')
const states=new Set()
for(let id=0;id<5;id++){
 for(const kind of ['win','loss'])for(const tier of ['point','set']){
  const duration=tier==='point'?1.25:FINISH
  for(let j=0;j<=100;j++){const pose=emotionPose(id,{kind,tier,age:duration*j/100,duration});assert.ok(Object.values(pose).every(Number.isFinite));assert.ok(pose.hop>=0&&pose.hop<=.35);assert.ok(pose.energy>=0&&pose.energy<=1)}
 }
 states.add(JSON.stringify(emotionPose(id,{kind:'win',tier:'set',age:1.4,duration:FINISH})))
 assert.ok(emotionClip(['idle','cheer','cry'],id,'win'))
}
assert.equal(states.size,5)
console.log('V4.7 emotion: point/set/tension/replay, all 5 heroes, no Match mutation PASS')
