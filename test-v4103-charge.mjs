import assert from 'node:assert/strict'
import {Match,CHARGE_MAX} from './dist/engine.mjs'
import {LabMatch} from './dist/lab-engine.mjs'
import {CHARGE_DEFAULTS,chargeProfile,chargeFraction} from './dist/charge-config.mjs'
import {attackCharge} from './dist/charge-feel.mjs'
import {readFile} from 'node:fs/promises'
assert.equal(CHARGE_MAX,.75)
assert.equal(chargeProfile({maxSeconds:999}).maxSeconds,3)
assert.equal(chargeProfile({maxSeconds:-1}).maxSeconds,.25)
assert.equal(chargeProfile({maxSeconds:NaN}).maxSeconds,.75)
for(const Type of [Match,LabMatch])for(const i of [0,1])for(const k of [4,5]){
 const m=Type===Match?new Match([0,1],'duo'):new LabMatch([0,1],'duo')
 m.server=1-i;m.hit(1-i);const p=m.p[i];Object.assign(m.ball,{x:9,z:p.z,y:2})
 assert(m.press(i,k));const max=k===4?.75:.9;m.tickInput(i,max/2);assert.equal(attackCharge(p),.5)
 m.tickInput(i,max/2);assert.equal(attackCharge(p),1)
 m.setChargeConfig({maxSeconds:2,smashMaxSeconds:2.4});assert.equal(p.chargeInput,null);assert.equal(m.phase,'rally')
 assert(m.press(i,k));m.tickInput(i,k===4?1:1.2);assert.equal(chargeFraction(p.chargeInput),.5)
 Object.assign(m.ball,{x:p.x,z:p.z,y:2});m.release(i,k);m.tickInput(i,.01);assert.equal(m.ball.charge,.5);assert.equal(m.ball.from,i)
}
const main=await readFile('dist/game.mjs','utf8'),lab=await readFile('dist/lab.mjs','utf8')
assert(main.includes('charge:session?undefined:getChargeConfig()'))
assert(main.includes("const locked=mode==='online'&&screen!=='menu'"))
assert(main.includes('charge:root=>chargeSheet(root,{locked,'))
assert(lab.includes('charge:getChargeConfig()'))
const saved=JSON.parse(await readFile('dist/charge-attack-config.json','utf8'));assert.deepEqual(saved,CHARGE_DEFAULTS)
console.log('PASS V4.10.3: default J 0.75 s / K 0.9 s, custom live apply, both sides, J/K, Lab and Full, offline-only config, JSON defaults')
