import assert from 'node:assert/strict'
import {mobileProfile,mobileSeatVisible,MobileFrameMonitor} from './dist/mobile-performance.mjs'
for(const [mode,budget] of [['high',28],['auto',12],['low',8]]){
 const p=mobileProfile(mode)
 const seats=Array.from({length:28},(_,i)=>i).filter(i=>mobileSeatVisible(i,p.crowd))
 assert.equal(seats.length,budget);assert.equal(seats.filter(i=>i<14).length,budget/2)
}
assert.equal(mobileProfile('auto',true).key,'low')
assert.equal(mobileProfile('auto',false,true).crowd,0)
assert.equal(mobileProfile('auto').shadows,false)
const m=new MobileFrameMonitor()
for(let i=0;i<400;i++)assert.equal(m.sample(1000/60),false)
m.reset();let dropped=false
for(let i=0;i<180;i++)dropped=m.sample(1000/30)||dropped
assert(dropped);assert(Math.abs(m.fps-30)<1)
m.reset();for(let i=0;i<10;i++)assert.equal(m.sample(1000),false)
console.log('PASS V5.0.6 mobile visual tiers, symmetric crowd, software load cut, sustained FPS fallback')
