import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
const root=resolve(process.argv[2]||'.')
const {Match}=await import(pathToFileURL(root+'/dist/engine.mjs'))
const {RescueMatch}=await import(pathToFileURL(root+'/dist/rescue-engine.mjs'))
const TutorialMatch=Match
const source=readFileSync(root+'/dist/game.mjs','utf8')
const expr=source.match(/const MatchType=(.*)/)[1]
const select=new Function('tutor','mode','session','Match','RescueMatch','TutorialMatch','return '+expr)
const relay=Function('return '+source.match(/const relayedEvents=(.*)/)[1])()
const Type=select(false,'online',{},Match,RescueMatch,TutorialMatch)
assert.equal(Type,RescueMatch,'Online must use the same rescue engine')
assert(relay.has('dive')&&relay.has('lunge'),'rescue events relay')
assert.match(source,/if\(!self\.diving&&!self\.lunging&&[\s\S]*?match\.move\(self/)
const actionCode=source.slice(source.indexOf('function applyGuestActions(){'),source.indexOf('function captureState(){'))
const guestActions=new Function('match','remoteInputs','let pendingBonus=0;'+actionCode+';applyGuestActions()')
const capCode=source.slice(source.indexOf('function captureState(){'),source.indexOf('function hostEvent('))
const capture=new Function('match','flow','freeze','cut',capCode+';return captureState()')
let count=0
function scene(i,dist=.5,y=1){
 const events=[],m=new Type([0,1],'duo','normal',(name,player,data)=>events.push({name,player,data}),{rng:()=>.5})
 m.server=1-i;m.hit(1-i);let p=m.p[i];Object.assign(m.ball,{x:p.x+m.reach(p)+dist,z:p.z,y})
 return {m,p,events}
}
function input(m,i,action,key,dir=[1,0]){
 if(i===1) guestActions(m,[{action,key,dir,bonus:0}])
 else if(action==='dash')m.dash(i,dir)
 else m[action](i,key)
}
for(const i of [0,1])for(const k of [4,5])for(const held of [false,true]){
 const {m,p,events}=scene(i)
 input(m,i,'dash');input(m,i,'press',k)
 if(!held)input(m,i,'release',k)
 m.tickInput(i,held?.09:.01)
 assert.equal(m.ball.from,i);assert.equal(m.ball.type,'clear');assert.equal(m.ball.charge,0)
 assert.equal(p.stats.dives,1);assert.equal(p.stamina,100-m.lab.diveStamina)
 assert.equal(p.recovery,m.lab.diveRecovery);assert.equal(p.chargeInput,null);assert.equal(p.pending,null)
 assert(events.some(e=>e.name==='dive'&&e.player===i))
 const snap=JSON.parse(JSON.stringify(capture(m,{stage:'live'},0,null)))
 assert.equal(snap.p[i].diving,m.lab.diveAnimation);assert(snap.p[i].rescueSlide)
 assert.equal(snap.p[i].stats.dives,1)
 count++
}
for(const i of [0,1]){
 let {m,p,events}=scene(i,.2);p.moving=true;p.dx=1;p.dz=0
 input(m,i,'press',4);input(m,i,'release',4);m.tickInput(i,.01)
 assert.equal(p.stats.lunges,1);assert(events.some(e=>e.name==='lunge'));count++
 for(const reason of ['tooFar','tooHigh','wrongDirection','noInput','expired','lowStamina']){
  const {m,p}=scene(i,reason==='tooFar'?2:.5,reason==='tooHigh'?2:1)
  input(m,i,'dash',null,reason==='wrongDirection'?[-1,0]:[1,0])
  if(reason==='expired')m.time+=m.lab.diveWindow+.01
  if(reason==='lowStamina')p.stamina=m.lab.diveStamina-1
  if(reason!=='noInput'){input(m,i,'press',4);input(m,i,'release',4);m.tickInput(i,.01)}
  assert.equal(p.stats.dives,0,reason);assert.equal(p.stats.lunges,0,reason);count++
 }
 {
  const {m,p}=scene(i,5)
  input(m,i,'press',4);m.tickInput(i,.5/2)
  assert(Math.abs(p.chargeInput.age/p.chargeInput.max-.5)<1e-6)
  Object.assign(m.ball,{x:p.x,z:p.z,y:2})
  input(m,i,'release',4);m.tickInput(i,.01)
  assert(Math.abs(m.ball.charge-.5)<1e-6);assert.equal(m.ball.from,i);count++
  const s=scene(i,5);input(s.m,i,'press',4);input(s.m,i,'dash');assert.equal(s.p.chargeInput,null);count++
  // Smash (key 5) fires immediately at max power (charge = 1.0) without entering chargeInput
  const sm=scene(i,-.3,2);input(sm.m,i,'press',5);
  assert.equal(sm.p.chargeInput,null);assert.equal(sm.m.ball.type,'smash');assert.equal(sm.m.ball.charge,1);assert.equal(sm.m.ball.from,i);count++
 }
}
console.log('PASS '+count+' rescue/charge cases including guest input, state serialization and relay selection')
