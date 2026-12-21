import assert from 'node:assert/strict'
import * as T from './dist/three.module.min.js'
import {buildArena3D} from './dist/arena3d.mjs'
import {shouldSendDirection} from './dist/mobile-optimize.mjs'
import {mobileTutorialMarkup,mobileTutorialAction,mobileHelpMarkup} from './dist/mobile-controls.mjs'
import {LESSONS} from './dist/tutorial.mjs'
const a=buildArena3D(),b=buildArena3D({mobileBatch:true}),tmp=new T.Matrix4()
function collect(arena){
 arena.group.updateMatrixWorld(true)
 let draws=0;const parts=[]
 arena.group.traverseVisible(m=>{
  if(!m.isMesh)return
  draws++
  const sig=[m.geometry.type,m.geometry.attributes.position.count,m.geometry.index?.count,m.material.color?.getHex(),m.material.emissive?.getHex(),m.material.roughness,m.material.metalness,m.castShadow,m.receiveShadow,m.renderOrder]
  for(let i=0;i<(m.isInstancedMesh?m.count:1);i++){
   if(m.isInstancedMesh){m.getMatrixAt(i,tmp);tmp.premultiply(m.matrixWorld)}else tmp.copy(m.matrixWorld)
   parts.push(JSON.stringify([...sig,...tmp.elements.map(v=>Math.round(v*1e5))]))
  }
 })
 return {draws,parts:parts.sort()}
}
for(let i=0;i<4;i++){
 for(const guest of [false,true]){
  a.layout(i,1.45,guest);b.layout(i,1.45,guest);a.update(1.23,.016);b.update(1.23,.016)
  const x=collect(a),y=collect(b)
  // instance matrices stored in float32. Quantization near rounding thresholds can differ
  // compare numeric matrices on sorted geometry + transform identity at float32 tolerance.
  const normalize=p=>JSON.parse(p).slice(0,10).join('/')+'/'+JSON.parse(p).slice(10).map(n=>Math.round(n/100)).join(',')
  assert.deepEqual(x.parts.map(normalize).sort(),y.parts.map(normalize).sort())
  assert(y.draws<x.draws*.65)
  console.log('arena',i,'guest',guest,'meshes',x.draws,'->',y.draws,'visual instances',x.parts.length)
 }
}
assert(shouldSendDirection('','1,0',0));assert(!shouldSendDirection('1,0','.9,.1',10));assert(shouldSendDirection('1,0','.9,.1',25));assert(shouldSendDirection('1,0','0,0',1));assert(shouldSendDirection('1,0','1,0',0,'release'));assert(!shouldSendDirection('0,0','0,0',100))
for(const [i,lesson] of LESSONS.entries()){assert(!/\{\w+\}/.test(mobileTutorialMarkup(lesson[1])));if(i>0&&i<8)assert(mobileTutorialAction(i,'ready'))}
assert.equal(mobileTutorialAction(6,'ready',true),'clear');assert.equal(mobileTutorialAction(7,'feed'),null);assert.equal(mobileTutorialAction(-1,'ready'),null);assert.match(mobileHelpMarkup(),/coach-touch-icon/)
console.log('PASS V5.1.0 arena equivalence, direction gate, tutorial touch prompts')
