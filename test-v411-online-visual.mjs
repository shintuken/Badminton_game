import assert from 'node:assert/strict'
import {buildArena3D} from './dist/arena3d.mjs'
import {CUT_DURATION,cinemaStateValid} from './dist/presentation.mjs'
import {Match,COURT_WIDTHS} from './dist/engine.mjs'
import {readFile} from 'node:fs/promises'
const stadium=buildArena3D({software:true})
for(let i=0;i<4;i++)for(const w of COURT_WIDTHS){
 stadium.layout(i,w,true)
 const g=stadium.group.children[i].getObjectByName('Far court gate')
 assert(g&&!g.visible)
 assert(stadium.group.children[i].children.filter(x=>x!==g).every(x=>x.visible))
 stadium.layout(i,w,false);assert(g.visible)
}
for(const i of [0,1])for(const id of [0,1,2,3,4]){
 const m=new Match(i?[0,id]:[id,0],'duo')
 let triggered=0;m.event=(name)=>{if(name==='ultimate'){triggered++;m.presentationHold=true}}
 m.server=1-i;m.hit(1-i);const p=m.p[i];p.rage=100
 Object.assign(m.ball,{x:p.x,y:2.4,z:p.z,from:1-i,t:.8})
 assert(m.hit(i,id===1?'smash':'ultimate'))
 assert.equal(triggered,1)
 const before=JSON.stringify(m.ball);m.update(CUT_DURATION)
 assert.equal(JSON.stringify(m.ball),before)
 m.presentationHold=false;m.update(.03);assert.notEqual(JSON.stringify(m.ball),before)
}
for(const i of [0,1])for(const t of [0,.15,.5,CUT_DURATION])assert(cinemaStateValid({i,t}))
for(const c of [null,{}, {i:2,t:0},{i:0,t:-.1},{i:1,t:1}])assert(!cinemaStateValid(c))
const js=await readFile('dist/game.mjs','utf8'),html=await readFile('dist/index.html','utf8'),server=await readFile('server.mjs','utf8')
assert(js.includes('cinematic:cut?{i:cut.i,t:cut.t}:null'))
assert(js.includes("match.presentationHold=flow.stage!=='live'||!!cut"))
assert(js.includes('stadium.layout(venue,width,isGuest())'))
assert(!html.includes('type="password"'))
assert(!server.includes('password(data.pass)'))
console.log('PASS V4.10.1: 12 mirrored venue/width visibility checks, 10 champion/side authoritative freezes, resume, cut validation, no password')
