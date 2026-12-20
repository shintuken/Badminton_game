import assert from 'node:assert/strict'
import {DIVE_CASES,makeDiveReview,diveReviewInput,selectDiveClip,diveClipProgress} from './dist/dive-review.mjs'
for(const kind of Object.keys(DIVE_CASES)){
 const m=makeDiveReview(kind);m.review.auto=true
 for(let i=0;i<36;i++)m.update(1/120,diveReviewInput(m,1/120))
 const p=m.p[0],sc=DIVE_CASES[kind]
 assert.equal(p.stats.dives,sc.miss||sc.lunge?0:1,kind)
 assert.equal(p.stats.lunges,sc.lunge?1:0,kind)
 assert.equal(p.stats.perfect,0,kind)
 assert.equal(m.ball.from,sc.miss?1:0,kind)
 if(!sc.miss&&!sc.lunge)assert.ok(diveClipProgress(p,m)>1/3)
}
assert.equal(selectDiveClip([{name:'diving_save',duration:1.4,tracks:Array(50)}]),undefined)
assert.ok(selectDiveClip([{name:'Dive_Save_V3_PoseBlock',duration:1.4,tracks:Array(50)}]))
console.log('PASS isolated 3D review: four directions, lunge, unreachable miss, clip selector')
