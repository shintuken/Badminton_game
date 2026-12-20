import assert from 'node:assert/strict'
import {Match,CHARGE_MAX} from './dist/engine.mjs'
import {ATTACK_KEYS,attackCharge,idleChargeStance,chargeGlow} from './dist/charge-feel.mjs'
import {poseState} from './dist/presentation.mjs'
assert.deepEqual(ATTACK_KEYS,['KeyJ','KeyK','KeyL'])
for(let id=0;id<5;id++)for(const key of [4,5]){
 const m=new Match([id,1],'duo'),p=m.p[0]
 m.server=1;m.hit(1);Object.assign(m.ball,{x:0,z:p.z+3,y:2.2,t:.6,tx:p.x,tz:p.z})
 assert(m.press(0,key));m.tickInput(0,(key===4?CHARGE_MAX:1.8)/2)
 assert.equal(attackCharge(p,m.phase),.5)
 assert(idleChargeStance(p));assert.equal(poseState(p,m.ball,m.phase,0).key,'ready')
 p.moving=true;p.dx=1;assert(['run','run2'].includes(poseState(p,m.ball,m.phase,.05).key))
 m.tickInput(0,1.8);assert.equal(attackCharge(p),1)
 assert(chargeGlow(p,'rally',.125)>chargeGlow(p,'rally',.375))
 assert.equal(chargeGlow(p,'rally',.125,true),chargeGlow(p,'rally',.375,true))
 assert(m.dash(0,[1,0]));assert.equal(attackCharge(p),null);assert.equal(chargeGlow(p,'rally',0),0)
}
assert.equal(attackCharge({chargeInput:{key:6,age:1,held:true}}),null)
assert.equal(attackCharge({chargeInput:{key:4,age:1,held:false}}),null)
assert.equal(attackCharge({chargeInput:{key:4,age:1,held:true}},'serve'),null)
console.log('V4.9.2: J/K/L, idle/run held charge, max pulse, soft flash and dash cancellation PASS (5 champions)')
