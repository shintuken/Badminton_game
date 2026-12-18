import assert from 'node:assert/strict'
import * as T from './dist/three.module.min.js'
import {readFile} from 'node:fs/promises'
import {Match,TARGET} from './dist/engine.mjs'
import {defenseProfile,aimDefenseRacket} from './dist/defense-feel.mjs'
import {loadGLB,attachRacket} from './dist/glb.mjs'
import {scoreboardState,Scoreboard} from './dist/scoreboard.mjs'
const cases=[
 ['low','net',.25,.3,.7,1.4],
 ['forehand','clear',1.02,.08,1.55,4],
 ['backhand','clear',-.82,.03,1.55,4],
 ['rear','clear',.2,-.8,1.8,5],
 ['block','smash',.18,.3,1.45,4],
]
for(let id=0;id<5;id++)for(const i of [0,1])for(const [want,inType,x,z,y,depth] of cases){
 const m=new Match(i?[1,id]:[id,1],'duo'),p=m.p[i],side=i?-1:1
 p.z=depth*side;m.server=1-i;assert(m.hit(1-i))
 Object.assign(m.ball,{type:inType,x:p.x+x*side,z:p.z-z*side,y})
 assert.notEqual(m.quality(p),'miss',want)
 assert(m.hit(i,'clear'))
 const state=JSON.stringify({p:m.p,b:m.ball})
 const prof=defenseProfile(p,m.ball,m.reach(p),0)
 assert.equal(prof?.kind,want,id+' '+i+' '+want)
 assert.equal(prof.weight,1)
 assert(defenseProfile(p,m.ball,m.reach(p),.17).weight<1)
 assert.equal(defenseProfile(p,m.ball,m.reach(p),.34).weight,0)
 assert.equal(JSON.stringify({p:m.p,b:m.ball}),state,'pose must not change game state')
 p.x+=.3;p.z-=.2
 assert.equal(defenseProfile(p,m.ball,m.reach(p),.12).kind,want,'contact pose must not switch mid-swing')
 assert.equal(defenseProfile(p,{...m.ball,type:'smash'},m.reach(p),0),null)
}
const node=()=>({textContent:'',dataset:{},hidden:false,classList:{toggle(){}},getAnimations(){return[]},setAttribute(){},replaceChildren(...c){this.children=c}})
const nodes=Object.fromEntries(['setLabel','scoreName0','scoreName1','score0','score1','setHistory'].map(k=>[k,node()]))
nodes.setHistory.ownerDocument={createElement:node}
const board=new Scoreboard({querySelector:k=>nodes[k.slice(1)],querySelectorAll:()=>[],classList:{toggle(){}}})
for(const mode of ['ai','duo','online','training']){
 const m=new Match([0,1],mode);board.reset();board.render(scoreboardState(m,mode))
 assert.equal(nodes.setHistory.hidden,mode==='training')
 assert(nodes.setHistory.children.every(g=>g.children.length===3))
 if(mode==='training')continue
 for(const [j,winner] of [1,0,1].entries()){
  for(let n=0;n<TARGET;n++){m.phase='rally';m.ball={};m.point(winner)}
  for(const guest of mode==='online'?[false,true]:[false]){
   board.render(scoreboardState(m,mode,guest))
   for(let slot=0;slot<2;slot++)for(let k=0;k<3;k++){
    const dot=nodes.setHistory.children[slot].children[k]
    const won=k<=j&&[1,0,1][k]===(guest?1-slot:slot)
    assert.equal(dot.className,won?'set-pip won':'set-pip')
    assert.equal(dot.textContent,'')
   }
  }
  if(j<2)m.update(m.wait)
 }
}
globalThis.fetch=async url=>new Response(await readFile(new URL(url,import.meta.url)))
globalThis.Image=class{set src(url){this.onerror()}}
for(const [id,name] of ['lyra','kael','zephyr','titan','volt'].entries()){
 const glb=await loadGLB('./dist/models/'+name+'.glb',{height:1.68})
 const layer=new T.Group(),hero=new T.Group();layer.add(hero);hero.add(glb.root)
 if(id===4){assert.equal(aimDefenseRacket(glb,layer,{},{weight:1}),false);continue}
 glb.racket=attachRacket(glb,{reverseGrip:id===0})
 const oldGrip=glb.racket.position.clone()
 const shaft=glb.racket.localToWorld(new T.Vector3(0,.475,0)).sub(glb.racket.getWorldPosition(new T.Vector3()))
 assert(shaft.z>.25,name+' racket head should point toward net in bind pose')
 for(const side of [0,1])for(const [kind,inType,x,z,y,depth] of cases){
  // Reset bind pose before testing each direction; no accumulation of rotations.
  for(const [n,b] of Object.entries(glb.bones)){b.quaternion.copy(glb.rest[n].q);b.position.copy(glb.rest[n].p)}
  hero.position.set(0,0,depth*(side?-1:1));hero.rotation.y=side?0:Math.PI
  const p={i:side,x:0,z:hero.position.z,swing:.34},ball={from:side,type:'clear',returnFrom:inType,sx:x*(side?-1:1),sz:p.z-z*(side?-1:1),sy:y}
  const pose=defenseProfile(p,ball,1.3)
  assert.equal(pose?.kind,kind)
  const bones=Object.values(glb.bones),lengths=bones.map(b=>b.position.length())
  const root=hero.position.clone(),grip=glb.racket.position.clone()
  assert(aimDefenseRacket(glb,layer,ball,pose))
  for(const [j,b] of bones.entries()){assert(b.quaternion.toArray().every(Number.isFinite));assert(Math.abs(b.position.length()-lengths[j])<1e-8)}
  assert(hero.position.equals(root)&&glb.racket.position.equals(grip))
 }
 assert(glb.racket.position.equals(oldGrip))
}
console.log('PASS V4.6: six set pips, online sides, 50 accepted defensive returns, stable contact pose, grip direction and bounded rig corrections')
