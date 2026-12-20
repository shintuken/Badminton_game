import assert from 'node:assert/strict'
import {Match,COURT_WIDTHS} from './dist/engine.mjs'
import {PHYSICS_DEFAULT,sanitizePhysics} from './dist/physics-balance.mjs'
const scenarios=[
 {label:'near tap',z:1.5,y:2,key:4,charge:0,type:'net',fault:null},
 {label:'far light',z:6.7,y:1,key:4,charge:0,type:'drop',fault:'SHORT'},
 {label:'charged clear',z:4,y:2,key:4,charge:1,type:'clear',fault:null},
 {label:'low smash',z:4,y:1,key:5,charge:1,type:'smash',fault:'NET'},
 {label:'high smash',z:4,y:2,key:5,charge:1,type:'smash',fault:null},
 {label:'overpowered',z:1.5,y:2.5,key:4,charge:1,type:'clear',fault:'OUT',physics:{clearMaxSpeed:10}}
]
let count=0
for(const width of COURT_WIDTHS)for(const i of [0,1])for(const sc of scenarios){
 const events=[],m=new Match([0,0],'duo','normal',(name,player,data)=>events.push({name,player,data}),{width,rng:()=>.5,physics:sc.physics})
 m.server=1-i;m.hit(1-i);const p=m.p[i],z=sc.z*(i?-1:1);p.z=z;Object.assign(m.ball,{x:0,y:sc.y,z});const before=p.rage,perfect=p.stats.perfect
 assert(m.action(i,sc.key,sc.charge),sc.label)
 const b=m.ball,hit=events.findLast(e=>e.name==='hit')
 assert.equal(b.type,sc.type);assert.equal(b.prediction.fault,sc.fault,sc.label)
 if(sc.fault){assert.equal(hit.data.q,'fault');assert.equal(p.stats.perfect,perfect);assert.equal(p.rage,before);assert(!b.crater)}
 else assert.equal(hit.data.q,'perfect')
 for(let f=0;f<600&&m.phase==='rally';f++)m.update(1/60)
 assert.equal(m.p[sc.fault?1-i:i].score,1,sc.label);assert.equal(m.p[sc.fault?i:1-i].score,0)
 assert.equal(events.filter(e=>e.name==='point').length,1)
 if(sc.fault==='NET'){assert.equal(b.z,0);assert(b.y<m.physics.netHeight)}
 count++
}
const clean=sanitizePhysics({gravity:NaN,netHeight:99,clearMinSpeed:8,clearMaxSpeed:4,extra:7})
assert.equal(clean.gravity,PHYSICS_DEFAULT.gravity);assert.equal(clean.netHeight,2.5);assert.equal(clean.clearMaxSpeed,8);assert(!('extra' in clean))
assert.deepEqual(new Match().physics,PHYSICS_DEFAULT)
console.log('PASS V4.8:',count,'shot scenarios, both sides and all widths; fault score, no Perfect/rage reward, config validation')
