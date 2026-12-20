import assert from 'node:assert/strict'
import {Match,CHARGE_MAX,COURT_WIDTHS} from './dist/engine.mjs'
import {DASH_BALANCE} from './dist/skill-balance.mjs'
function incoming(i=0,width=1.35){
 const m=new Match([1,1],'duo','normal',()=>{},{width,rng:()=>.5})
 m.server=1-i;m.hit(1-i);const p=m.p[i]
 Object.assign(m.ball,{x:9,y:2,z:p.z});return [m,p]
}
for(const width of COURT_WIDTHS)for(const i of [0,1]){
 for(const k of [4,5]){
  const [m,p]=incoming(i,width)
  assert(m.press(i,k))
  assert(!m.press(i,k===4?5:4));assert.equal(p.chargeInput.key,k)
  m.tickInput(i,.4);assert.equal(p.chargeInput.age,.4)
  // A second key is ignored and cannot steal accumulated charge.
  m.tickInput(i,CHARGE_MAX);assert.equal(p.chargeInput.age,CHARGE_MAX)
  Object.assign(m.ball,{x:p.x,y:2,z:p.z})
  m.tickInput(i,.016);assert.equal(m.ball.from,i)
  assert.equal(m.ball.type,k===4?'clear':'smash')
  assert.equal(m.ball.charge,1);assert.equal(p.chargeInput,null)
  const hits=p.stats.hits;m.tickInput(i,.5);assert.equal(p.stats.hits,hits)
 }
 const [m,p]=incoming(i,width)
 assert(m.press(i,4));m.tickInput(i,.25);assert(m.dash(i,[1,0]));assert.equal(p.chargeInput,null);assert.equal(p.charges,DASH_BALANCE.maxCharges-1)
 p.dash=0;p.burst=null
 m.move(p,1,0,10);assert.equal(p.x,4.42*width)
 p.x=0;assert(m.press(i,4));m.release(i,4);m.tickInput(i,.01);assert(p.pending);assert.equal(p.pending.charge,0)
 m.cancelInput(i);p.rage=100;assert(!m.action(i,6));assert.equal(p.rage,100);assert(!p.pending);assert(!m.action(i,5));assert(p.pending)
 Object.assign(m.ball,{x:p.x,y:2,z:p.z});assert(m.action(i,5));assert.equal(p.rage,0);assert(m.ball.kaelUltimate)
}
// Net tap, charged clear from the same position, light and full clear depth, both sides and widths.
for(const width of COURT_WIDTHS)for(const i of [0,1]){
 function shot(z,charge,key=4){const [m,p]=incoming(i,width);p.z=z*(i?-1:1);Object.assign(m.ball,{x:p.x,y:2,z:p.z});assert(m.action(i,key,charge));return m.ball}
 const light=shot(1.5,0),heavy=shot(1.5,1),farLight=shot(4,0),farHeavy=shot(4,1)
 assert.equal(light.type,'net');assert(Math.abs(light.tz)<1.2);assert.equal(heavy.type,'clear');assert(Math.abs(heavy.tz)>6)
 assert.equal(farLight.type,'drop');assert(Math.abs(farHeavy.tz)>Math.abs(farLight.tz));assert.equal(shot(1.5,.25).type,'net');assert.equal(shot(1.5,.26).type,'clear')
 const [m,p]=incoming(i,width);p.z=1.5*(i?-1:1);assert(m.press(i,4));assert(m.release(i,4));Object.assign(m.ball,{x:p.x,y:1.2,z:p.z});m.tickInput(i,.01);assert.equal(m.ball.type,'net')
}
{const events=[];const [m,p]=incoming();m.event=(t)=>events.push(t);m.press(0,5);m.tickInput(0,CHARGE_MAX/2);m.tickInput(0,CHARGE_MAX/2);m.tickInput(0,.2);assert.equal(events.filter(x=>x==='chargeMax').length,1)}
assert.equal(new Match().width,1.45)
// Charge forces position trade-off and faster attack without shrinking recovery/physics windows to zero.
{const [a,p]=incoming(),[b,q]=incoming();a.press(0,5);a.tickInput(0,CHARGE_MAX);a.move(p,1,0,.1);b.move(q,1,0,.1);assert(p.x<q.x*.66);Object.assign(a.ball,{x:p.x,y:2,z:p.z});Object.assign(b.ball,{x:q.x,y:2,z:q.z});a.tickInput(0,.01);b.action(0,5);assert(a.ball.duration<b.ball.duration);assert(a.ball.duration>=.57)}
// New active passives trigger automatically on valid contacts; L not armed and doesn't activate on low rage.
{const [m,p]=incoming();p.rage=10;assert(!m.action(0,6));assert.equal(p.cd,0);Object.assign(m.ball,{x:0,y:2,z:p.z});m.action(0,5,1);assert(p.buff>0&&p.cd>0)}
// Deterministic corner/speed pressure bot trials from center. Compare return rates,
// not full human win rates. Same seeded randomness and all court widths.
function rng(seed){return ()=>{seed=(1664525*seed+1013904223)>>>0;return seed/4294967296}}
for(const width of COURT_WIDTHS){
 const rates={}
 for(const difficulty of ['easy','normal','hard']){
  let returned=0
  for(let n=0;n<120;n++){
   const m=new Match([n%5,(n+1)%5],'ai',difficulty,()=>{},{width,rng:rng(n+7654)})
   m.server=1;m.hit(1);m.p[0].x=0;m.p[0].z=4;Object.assign(m.ball,{x:0,y:2,z:4})
   m.p[0].aim=[n%2?1:-1,0];m.hit(0,n%3===0?'smash':n%3===1?'drop':'clear',n%2?1:0)
   for(let f=0;f<300&&m.phase==='rally'&&m.ball.from===0;f++)m.update(1/60)
   if(m.ball.from===1)returned++
  }
  rates[difficulty]=returned
 }
 console.log('AI corner stress, width',width,rates)
 assert(rates.easy<rates.normal&&rates.normal<rates.hard)
 assert(rates.normal>0&&rates.normal<120&&rates.hard<120,'both bots must be beatable in corner test')
}
console.log('PASS V3.3a controls, charge, single-key drop, direct Ultimate, court bounds, automatic passives and AI stress')
