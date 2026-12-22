import assert from 'node:assert/strict'
import {TutorialMatch,tutorialKeys} from './dist/tutorial.mjs'
import {flightPosition} from './dist/engine.mjs'
const dt=1/60
const m=new TutorialMatch([2,0],'training','easy',()=>{},{rng:()=>.5})
function advance(dir=[0,0],num=300,stop=()=>false){for(let i=0;i<num&&!stop();i++)m.advance(dt,dir)}
function wait(state){advance([0,0],300,()=>m.state===state);assert.equal(m.state,state)}
function setup(n){m.prepare(n);if(m.state==='position'){assert(!m.press(0,4));assert(!m.press(0,6));wait('ready');if(n===2){assert(m.p[0].x>0&&m.p[0].z>0)}else{assert.equal(m.p[0].x,m.stand.x);assert.equal(m.p[0].z,m.stand.z)}let pos=[m.p[0].x,m.p[0].z];advance([1,1],30);assert.deepEqual([m.p[0].x,m.p[0].z],pos);if(n>=3&&n!==6){assert.notEqual(m.quality(m.p[0]),'miss')}if(n!==2){let b=m.ball,t=Math.abs(b.sz)/(Math.abs(b.sz)+Math.abs(b.tz));assert(flightPosition(b,t).y>1.55)}}}
function shot(k,charge){assert(m.press(0,k),JSON.stringify({stage:m.stage,state:m.state,p:m.p[0].x,b:m.ball}));if(k!==6){advance([0,0],Math.round(charge*(k===4?.75:.9)/dt));m.release(0,k);advance([0,0],1)}assert.equal(m.state,'flight');let b=m.ball;let t=Math.abs(b.sz)/(Math.abs(b.sz)+Math.abs(b.tz));assert(flightPosition(b,t).y>1.55);advance([0,0],300,()=>['pass','fail'].includes(m.state));assert(b.tz<0);return m.state}
setup(1);advance([1,0],300,()=>m.state==='pass');assert.equal(m.state,'pass')
setup(2);assert.equal(shot(4,0),'pass')
setup(3);assert.equal(shot(4,1),'fail');setup(3);assert.equal(shot(4,0),'pass')
setup(4);assert.equal(shot(4,0),'fail');setup(4);assert.equal(shot(4,1),'pass')
setup(5);assert.equal(shot(5,1),'pass')
setup(6);assert(!m.press(0,4));assert(m.dash(0));assert.equal(m.state,'dash');wait('ready');assert(m.quality(m.p[0])!=='miss');assert.equal(shot(4,0),'pass')
setup(7);assert.equal(m.p[0].rage,100);assert.equal(shot(6,0),'pass')
assert.match(tutorialKeys('Giữ {j} hoặc {k}', ['W','A','S','D','J','K','L']), /<kbd.*>J<\/span>.*<kbd.*>K<\/span>/)
console.log('PASS full 7-step tutorial: real flight, success/fail, charge, dash gate, ultimate')

// Graduation: only the real end of a rally can change the score. Contact never does.
const {GraduationMatch}=await import('./dist/tutorial.mjs')
const {scoreboardState}=await import('./dist/scoreboard.mjs')
const final=new GraduationMatch([2,0],()=>{},{rng:()=>.5})
const scores=()=>scoreboardState(final,'training').players.map(p=>p.score)
const settle=()=>{for(let i=0;i<900&&final.phase==='rally';i++)final.update(dt);assert.notEqual(final.phase,'rally')}
final.ai=()=>{} // deterministic controlled return/landing test
assert.deepEqual(scores(),[0,0])
assert(final.press(0,4));assert(final.release(0,4))
assert.deepEqual(scores(),[0,0])
// Simulate a real return before landing; no scoring on either contact.
final.p[1].x=final.ball.tx;final.p[1].z=final.ball.tz
final.ball.x=final.p[1].x;final.ball.z=final.p[1].z;final.ball.y=1.4
assert(final.hit(1,'clear',0,false))
assert.deepEqual(scores(),[0,0])
settle();assert.deepEqual(scores(),[0,1]);assert(!final.completed)
final.update(final.wait+.01)
for(let n=1;n<=3;n++){
 final.server=0;final.placeServe();assert(final.press(0,4));assert(final.release(0,4));assert.deepEqual(scores(),[n-1,1])
 settle();assert.deepEqual(scores(),[n,1])
 assert.equal(final.completed,n===3)
 final.point(0);assert.deepEqual(scores(),[n,1]) // duplicate finalization ignored
 if(n<3)final.update(final.wait+.01)
}
assert.equal(final.phase,'over');assert.equal(final.set,1);assert.equal(final.history.length,0)
assert.equal(scoreboardState(final,'training').challenge,true)
// Practice score is actual landed-point count, never number of strikes.
const {Match}=await import('./dist/engine.mjs')
const free=new Match([2,0],'training')
free.rally=19;assert.deepEqual(scoreboardState(free,'training').players.map(p=>p.score),[0,0])
free.phase='rally';free.ball={};free.point(0)
assert.deepEqual(scoreboardState(free,'training').players.map(p=>p.score),[1,0])
assert.deepEqual(scoreboardState(m,'training').players.map(p=>p.score),[0,0])
console.log('PASS graduation: contact/return never score, losing rally, 3 real wins, duplicate point gate, free practice tally')

