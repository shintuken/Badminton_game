import assert from 'node:assert/strict'
import {TutorialMatch,GraduationMatch} from './dist/tutorial.mjs'
const m=new TutorialMatch([2,0],'ai','easy',()=>{})
m.prepare(1)
for(let i=0;i<150;i++)m.advance(1/60,[1,0])
assert.equal(m.state,'pass')
m.prepare(2)
for(let i=0;i<200&&m.state!=='ready';i++)m.advance(1/60,[0,0])
assert.equal(m.state,'ready')
const {x,z}=m.p[0]
assert(m.press(0,4))
for(let i=0;i<30;i++)m.advance(1/60,[-1,0])
assert.deepEqual([m.p[0].x,m.p[0].z],[x,z])
assert(m.release(0,4))
assert(m.ball.tx< -3 && m.ball.charge>.59)
for(let i=0;i<240;i++)m.advance(1/60,[0,0])
assert.equal(m.state,'pass')
for(let stage=3;stage<=7;stage++){
 m.prepare(stage)
 for(let i=0;i<350&&m.state!=='ready';i++)m.advance(1/60,[0,0])
 assert.equal(m.state,'ready','stuck '+stage)
}
const g=new GraduationMatch([2,0],()=>{})
assert(g.press(0,4));g.update(.05);assert(g.release(0,4));assert(g.ball.tx<0)
console.log('PASS tutorial movement, charge, crossing, feeds 3–7 and graduation serve')
