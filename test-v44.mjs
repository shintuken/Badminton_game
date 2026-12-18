import assert from 'node:assert/strict'
import * as T from './dist/three.module.min.js'
import {Match,TARGET,flightPosition} from './dist/engine.mjs'
import {scoreboardState,Scoreboard} from './dist/scoreboard.mjs'
import {makeShuttle,orientShuttle,contactStyle,trueShuttlePlain,shuttleDirection} from './dist/shuttle-feel.mjs'
import {strokeImpact,shotFeel} from './dist/shot-feel.mjs'
import {readFile} from 'node:fs/promises'

for(const mode of ['ai','duo','online','training']){
 const match=new Match([0,1],mode)
 assert.deepEqual(scoreboardState(match,mode).players.map(p=>p.tag),['P1',mode==='ai'||mode==='training'?'BOT':'P2'])
 if(mode==='training')continue
 // Score increments, round break, alternating winners, match over.
 for(const [i,winner] of [0,1,0].entries()){
  for(let n=0;n<TARGET;n++){
   match.phase='rally';match.ball={};match.point(winner)
   const s=scoreboardState(match,mode)
   assert.equal(s.players[winner].score,n+1)
   assert.equal(s.set,i+1)
  }
  const s=scoreboardState(match,mode)
  assert.equal(s.history.length,i+1)
  assert.equal(s.history[i].slot,winner)
  if(mode==='online'){
   const guest=scoreboardState(match,mode,true)
   assert.equal(guest.players[0].id,1)
   assert.equal(guest.history[i].slot,1-winner)
  }
  if(i<2){match.update(match.wait);assert.deepEqual(match.p.map(p=>p.score),[0,0])}
 }
 assert.equal(match.phase,'over')
}
const node=()=>({textContent:'',dataset:{},hidden:false,classList:{toggle(){}},getAnimations(){return []},animate(){this.animated=(this.animated||0)+1},setAttribute(){},replaceChildren(...children){this.children=children}})
const nodes=Object.fromEntries(['setLabel','scoreName0','scoreName1','score0','score1','setHistory'].map(key=>[key,node()]))
nodes.setHistory.ownerDocument={createElement:node}
const root={querySelector:k=>nodes[k.slice(1)],querySelectorAll:()=>[nodes.score0,nodes.score1],classList:{toggle(){}}}
const sb=new Scoreboard(root),match=new Match([0,1],'ai')
sb.render(scoreboardState(match,'ai'))
assert.equal(nodes.score0.textContent,0);assert.equal(nodes.setHistory.hidden,false)
match.phase='rally';match.ball={};match.point(0)
sb.render(scoreboardState(match,'ai'));assert.equal(nodes.score0.textContent,1);assert.equal(nodes.score0.animated,1)
sb.render(scoreboardState(match,'ai'));assert.equal(nodes.score0.animated,1)
match.p[1].score=7;match.phase='rally';match.ball={};match.point(1)
sb.render(scoreboardState(match,'ai'));assert.equal(nodes.score1.textContent,8)
assert.equal(nodes.setHistory.children[1].children[0].className,'set-pip won')
assert.equal(nodes.setHistory.hidden,false)
match.update(match.wait);sb.render(scoreboardState(match,'ai'));assert.equal(nodes.score0.textContent,0);assert.equal(nodes.score1.textContent,0)
sb.reset();sb.render(scoreboardState(new Match([2,3],'duo'),'duo'));assert.equal(nodes.setHistory.hidden,false)
assert.equal(nodes.scoreName0.textContent,'P1 · Zephyr')

for(const type of ['clear','drive','drop','net','smash','serve','ultimate'])for(const side of [-1,1]){
 const ball={type,sx:0,sz:4*side,sy:1.6,tx:2,tz:-4*side,arc:type==='clear'?3.9:1,curve:.2,duration:1,ultimate:type==='ultimate'}
 const model=makeShuttle()
 for(const t of [0,.15,.5,.85,1]){
  ball.t=t;orientShuttle(model,ball)
  const v=shuttleDirection(ball),axis=new T.Vector3(0,1,0).applyQuaternion(model.quaternion)
  assert(axis.distanceTo(v)<1e-6)
  const ahead=flightPosition(ball,Math.min(1,t+.007)),behind=flightPosition(ball,Math.max(0,t-.007))
  assert(v.dot(new T.Vector3(ahead.x-behind.x,ahead.y-behind.y,ahead.z-behind.z))<0)
 }
 assert(model.children.length>10)
 const dims=new T.Box3().setFromObject(model,true).getSize(new T.Vector3())
 assert(Math.max(...dims)<.65,'shuttle should remain small relative to athletes')
 model.traverse(o=>{if(o.geometry?.type==='SphereGeometry')assert.equal(o.geometry.parameters.radius,1,'software renderer assumes unit sphere')})
}
assert(contactStyle('clear').span>contactStyle('drive').span)
assert(contactStyle('drop').span<contactStyle('drive').span)
assert.equal(contactStyle('net').beam,0)
assert(shotFeel('clear').trail>shotFeel('drop').trail)
for(const type of ['clear','drive','drop','net'])assert.equal(strokeImpact(type,1,true).shake,0)
assert(strokeImpact('smash',1,true).shake>0)
assert(trueShuttlePlain({ultimate:true,decoy:{active:true}}))
assert(trueShuttlePlain({ultimate:true,decoy:{active:false}}))
assert(!trueShuttlePlain({ultimate:true}))
const html=await readFile(new URL('./dist/index.html',import.meta.url),'utf8')
for(const id of ['scoreboard','score0','score1','scoreName0','scoreName1','setLabel','setHistory'])assert.equal((html.match(new RegExp('id="'+id+'"','g'))||[]).length,1)
for(const id of ['sets','roundInfo','rally'])assert(!html.includes('id="'+id+'"'))
console.log('PASS V4.4: score 0–8, BO3 history / sides / reset, independent point animation, shuttle orientation, shot profiles, Volt plain real shuttle')
